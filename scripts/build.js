import path from "node:path";
import { execFileSync as exec_file } from "node:child_process";
import { copyFile as copy_file, readFile as read_file, rm, writeFile as write_file } from "node:fs/promises";
import { globSync as glob } from "node:fs";
import { styleText as style_text } from "node:util";
import { fileURLToPath } from "node:url";
import { gzipSync as gzip } from "node:zlib";
import { rolldown } from "rolldown";

const is_debug = process.argv.includes("--debug");
const is_production = !is_debug;
const skip_git_tag_resolution = process.env.SKIP_GIT_TAG_RESOLUTION === "true";

const root_dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src_dir = path.join(root_dir, "src");
const dist_dir = path.join(root_dir, "dist");

await build();

async function build() {
    const start_time = performance.now();

    await Promise.all([
        rm(dist_dir, { recursive: true, force: true }),
        rm(path.join(root_dir, "coverage"), { recursive: true, force: true })
    ]);

    const plugins = glob("src/plugins/*/index.js", { cwd: root_dir })
        .map(p => path.basename(path.dirname(p)))
        .sort();

    for (const plugin_name of plugins) {
        const targets = [
            { format: "iife", optimize: false },
            { format: "es", optimize: false },
            is_production && { format: "iife", optimize: true },
            is_production && { format: "es", optimize: true }
        ].filter(Boolean);

        for (const { format, optimize } of targets) {
            await bundle_plugin({ plugin_name, format, optimize });
        }
    }

    const version = is_production && !skip_git_tag_resolution
        ? obtain_version_from_tag()
        : null;

    await Promise.all(plugins.map(name => copy_plugin_assets(name, version)));

    const elapsed = ((performance.now() - start_time) / 1000).toFixed(2);
    console.log(`Built ${plugins.length} plugins in ${elapsed} s`);
}

async function bundle_plugin({ plugin_name, format, optimize }) {
    const ext_format = format === "es" ? ".esm" : "";
    const ext_min = optimize ? ".min" : "";
    const file_name = `alpinegear-${plugin_name}${ext_format}${ext_min}.js`;
    const output_file = path.join(dist_dir, plugin_name, file_name);
    const entry_id = `virtual:${plugin_name}:${format}:${optimize}`;

    const entry_code = format === "iife"
        ? `import { listen } from "@/utilities/utils.js";
           import __${plugin_name} from "@/plugins/${plugin_name}/index.js";
           listen(document, "alpine:init", () => Alpine.plugin(__${plugin_name}));`
        : `import plugin from "@/plugins/${plugin_name}/index.js";
           export default plugin;
           export * from "@/plugins/${plugin_name}/index.js";`;

    const bundle = await rolldown({
        input: entry_id,
        treeshake: {
            propertyReadSideEffects: false
        },
        resolve: {
            alias: {
                "@": src_dir
            }
        },
        transform: {
            define: {
                __DEV__: String(!optimize),
                __IIFE__: String(format === "iife")
            }
        },
        experimental: {
            attachDebugInfo: "none"
        },
        plugins: [
            virtual_entry(entry_id, entry_code)
        ]
    });

    try {
        const { output } = await bundle.write({
            file: output_file,
            format,
            minify: optimize,
            comments: !optimize,
            intro: format === "iife" ? "\"use strict\";" : undefined
        });

        const code = output[0].code;
        const raw_size = Buffer.byteLength(code);
        const gz_size = gzip(code).length;

        console.log(`Produced '${style_text("cyan", file_name)}': ${format_size(raw_size)} → ${format_size(gz_size)} (gzip)`);
    }
    finally {
        await bundle.close();
    }
}

async function copy_plugin_assets(plugin_name, version) {
    const plugin_src = path.join(src_dir, "plugins", plugin_name);
    const plugin_dist = path.join(dist_dir, plugin_name);

    const tasks = [
        copy_file(path.join(plugin_src, "README.md"), path.join(plugin_dist, "README.md")),
        copy_file(path.join(root_dir, "LICENSE"), path.join(plugin_dist, "LICENSE"))
    ];

    if (version) {
        const pkg_path = path.join(plugin_src, "package.json");
        const data = JSON.parse(await read_file(pkg_path, "utf8"));
        data.version = version;

        tasks.push(
            write_file(path.join(plugin_dist, "package.json"), JSON.stringify(data, null, 2) + "\n")
                .then(() => console.log(`Updating version in ${style_text("cyan", path.relative(root_dir, pkg_path))} to ${style_text("green", version)}`))
        );
    }

    await Promise.all(tasks);
}

function virtual_entry(id, code) {
    const resolved_id = `\0${id}`;
    return {
        name: "virtual-entry",
        resolveId(source) {
            if (source === id) {
                return resolved_id;
            }
        },
        load(source) {
            if (source === resolved_id) {
                return code;
            }
        }
    };
}

function obtain_version_from_tag() {
    try {
        const tag = exec_file("git", ["describe", "--tags", "--abbrev=0"], {
            cwd: root_dir,
            encoding: "utf8"
        }).trim().replace(/^v/, "");

        if (/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(tag)) {
            return tag;
        }
    }
    catch {
        // handled below
    }

    throw new Error("Failed to obtain version from 'git' tags.");
}

function format_size(length) {
    return length >= 1024
        ? `${(length / 1024).toFixed(2)} kB`
        : `${length} B`;
}
