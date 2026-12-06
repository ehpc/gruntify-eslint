"use strict";

module.exports = function(grunt) {
    grunt.registerMultiTask("eslint", "Validate files with ESLint", function() {
        var done = this.async();
        var files = this.filesSrc;
        var options = this.options({
            silent: false,
            quiet: false,
            maxWarnings: -1,
            format: "stylish",
            callback: "false",
            terminateOnCallback: "true"
        });

        if (files.length === 0) {
            console.log("No Files specified");
            return done();
        }

        var engineOptions = Object.assign({}, options);
        ["silent", "quiet", "maxWarnings", "format", "callback", "terminateOnCallback", "outputFile"].forEach(function(key) {
            delete engineOptions[key];
        });
        if (engineOptions.configFile) {
            engineOptions.overrideConfigFile = engineOptions.configFile;
        }
        delete engineOptions.configFile;
        if (engineOptions.cacheFile && !engineOptions.cacheLocation) {
            engineOptions.cacheLocation = engineOptions.cacheFile;
        }
        delete engineOptions.cacheFile;
        if (engineOptions.baseConfig === false) {
            delete engineOptions.baseConfig;
        } else if (engineOptions.baseConfig === true) {
            engineOptions.baseConfig = { extends: "eslint:recommended" };
        }
        var config = Object.assign({}, engineOptions.overrideConfig);
        if (engineOptions.envs) {
            config.env = Object.assign({}, config.env);
            engineOptions.envs.forEach(function(name) { config.env[name] = true; });
            delete engineOptions.envs;
        }
        if (engineOptions.globals) {
            config.globals = Object.assign({}, config.globals);
            engineOptions.globals.forEach(function(item) {
                var parts = item.split(":");
                config.globals[parts[0]] = parts[1] === "true" || parts[1] === "writable";
            });
            delete engineOptions.globals;
        }
        ["parser", "parserOptions", "rules"].forEach(function(key) {
            if (engineOptions[key] !== undefined) {
                config[key] = engineOptions[key];
                delete engineOptions[key];
            }
        });
        if (Array.isArray(engineOptions.plugins)) {
            config.plugins = engineOptions.plugins;
            delete engineOptions.plugins;
        }
        if (engineOptions.ignorePattern) {
            config.ignorePatterns = engineOptions.ignorePattern;
            delete engineOptions.ignorePattern;
        }
        if (Object.keys(config).length) engineOptions.overrideConfig = config;
        if (typeof engineOptions.reportUnusedDisableDirectives === "boolean") {
            engineOptions.reportUnusedDisableDirectives = engineOptions.reportUnusedDisableDirectives ? "error" : "off";
        }

        (async function() {
            var ESLint = await require("eslint").loadESLint({ useFlatConfig: false });
            var eslint = new ESLint(engineOptions);
            var results = await eslint.lintFiles(files);
            var response = results.reduce(function(total, result) {
                ["errorCount", "warningCount", "fixableErrorCount", "fixableWarningCount"].forEach(function(key) {
                    total[key] += result[key];
                });
                return total;
            }, { results: results, errorCount: 0, warningCount: 0, fixableErrorCount: 0, fixableWarningCount: 0 });

            if (typeof options.callback === "function") {
                if (options.terminateOnCallback) return done(options.callback(response));
                response = options.callback(response) || response;
            }
            var formatter = await eslint.loadFormatter(options.format);
            if (options.fix) await ESLint.outputFixes(response.results);
            if (options.quiet) response.results = ESLint.getErrorResults(response.results);
            var report = await formatter.format(response.results);
            if (options.outputFile) {
                grunt.file.write(options.outputFile, report);
                grunt.log.writeln("Report written to " + options.outputFile);
            } else {
                console.log(report);
            }
            return done(options.silent || (response.errorCount === 0 && !(options.maxWarnings > -1 && response.warningCount > options.maxWarnings)));
        })().catch(function(error) {
            grunt.log.error(error);
            done(false);
        });
    });
};
