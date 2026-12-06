"use strict";
process.chdir(__dirname);
require("grunt").tasks(["eslint:sample"], { color: false });
