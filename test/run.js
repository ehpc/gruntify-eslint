"use strict";

var assert = require("assert");
var fs = require("fs");
var os = require("os");
var path = require("path");
var spawnSync = require("child_process").spawnSync;
var temp = fs.mkdtempSync(path.join(os.tmpdir(), "gruntify-eslint-"));
var input = path.join(temp, "input.js");
var fixture = path.join(__dirname, "fixtures", "input.js");
var report = path.join(temp, "report.txt");
var callback = path.join(temp, "callback.json");
var config = path.join(temp, "eslint.json");
var grunt = require.resolve("grunt/bin/grunt");
var gruntfile = path.join(__dirname, "Gruntfile.js");

function run(extra) {
    var env = Object.assign({}, process.env, { LINT_FIXTURE: input, LINT_RULE: "error" }, extra);
    return spawnSync(process.execPath, [grunt, "--gruntfile", gruntfile, "--no-color", "eslint:sample"], { env: env, encoding: "utf8" });
}

try {
    fs.copyFileSync(fixture, input);
    var failed = run({});
    assert.notStrictEqual(failed.status, 0, failed.stdout + failed.stderr);
    assert.match(failed.stdout + failed.stderr, /Missing semicolon/);
    var warnings = run({ LINT_RULE: "warn", LINT_MAX_WARNINGS: "1" });
    assert.notStrictEqual(warnings.status, 0, warnings.stdout + warnings.stderr);
    var quiet = run({ LINT_RULE: "warn", LINT_QUIET: "1" });
    assert.strictEqual(quiet.status, 0, quiet.stdout + quiet.stderr);
    assert.doesNotMatch(quiet.stdout + quiet.stderr, /Missing semicolon/);
    var silent = run({ LINT_SILENT: "1" });
    assert.strictEqual(silent.status, 0, silent.stdout + silent.stderr);
    var terminated = run({ LINT_CALLBACK: callback, LINT_TERMINATE: "1" });
    assert.notStrictEqual(terminated.status, 0, terminated.stdout + terminated.stderr);
    assert.strictEqual(JSON.parse(fs.readFileSync(callback, "utf8")).errorCount, 2);
    var nested = path.join(temp, "nested");
    fs.mkdirSync(nested);
    var nestedInput = path.join(nested, "input.js");
    fs.copyFileSync(fixture, nestedInput);
    fs.writeFileSync(path.join(temp, ".eslintrc.json"), JSON.stringify({
        root: true,
        env: { node: true },
        rules: { semi: ["error", "always"] },
        overrides: [{ files: ["nested/*.js"], rules: { semi: "off" } }]
    }));
    var discovered = run({ LINT_FIXTURE: nestedInput, LINT_DISCOVERY: "1" });
    assert.strictEqual(discovered.status, 0, discovered.stdout + discovered.stderr);
    var parentRules = run({ LINT_DISCOVERY: "1" });
    assert.notStrictEqual(parentRules.status, 0, parentRules.stdout + parentRules.stderr);
    fs.writeFileSync(config, JSON.stringify({ env: { node: true }, rules: { semi: ["warn", "always"] } }));
    var custom = run({ LINT_CONFIG: config, LINT_CALLBACK: callback, LINT_OUTPUT: report });
    assert.strictEqual(custom.status, 0, custom.stdout + custom.stderr);
    assert.match(fs.readFileSync(report, "utf8"), /Missing semicolon/);
    var result = JSON.parse(fs.readFileSync(callback, "utf8"));
    assert.strictEqual(result.errorCount, 0);
    assert.strictEqual(result.warningCount, 2);
    assert.strictEqual(result.results[0].filePath, input);
    var fixed = run({ LINT_FIX: "1" });
    assert.strictEqual(fixed.status, 0, fixed.stdout + fixed.stderr);
    assert.match(fs.readFileSync(input, "utf8"), /var value = 1;/);
    assert.match(fs.readFileSync(input, "utf8"), /module\.exports = value;/);
} finally {
    fs.rmSync(temp, { recursive: true, force: true });
}
