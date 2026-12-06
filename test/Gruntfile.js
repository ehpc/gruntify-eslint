module.exports = function(grunt) {
    var file = process.env.LINT_FIXTURE;
    var rule = process.env.LINT_RULE;
    var options = {
        useEslintrc: false,
        envs: ["node"],
        rules: { semi: [rule, "always"] }
    };
    if (process.env.LINT_CONFIG) {
        delete options.envs;
        delete options.rules;
        options.configFile = process.env.LINT_CONFIG;
    }
    if (process.env.LINT_DISCOVERY) {
        delete options.useEslintrc;
        delete options.envs;
        delete options.rules;
    }
    if (process.env.LINT_SILENT) options.silent = true;
    if (process.env.LINT_MAX_WARNINGS) options.maxWarnings = 0;
    if (process.env.LINT_QUIET) options.quiet = true;
    if (process.env.LINT_FIX) options.fix = true;
    if (process.env.LINT_CALLBACK) {
        options.terminateOnCallback = Boolean(process.env.LINT_TERMINATE);
        options.callback = function(response) {
            grunt.file.write(process.env.LINT_CALLBACK, JSON.stringify(response));
            return process.env.LINT_TERMINATE ? false : response;
        };
    }
    if (process.env.LINT_OUTPUT) options.outputFile = process.env.LINT_OUTPUT;
    grunt.initConfig({ eslint: { sample: { options: options, src: [file] } } });
    grunt.loadTasks("../tasks");
};
