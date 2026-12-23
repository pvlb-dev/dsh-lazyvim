-- Options are automatically loaded before lazy.nvim startup
-- Default options that are always set: https://github.com/LazyVim/LazyVim/blob/main/lua/lazyvim/config/options.lua
-- Add any additional options here
--
-- DSH defaults for the half-width editor pane.
vim.opt.wrap = true
vim.opt.showbreak = "+++ "
vim.opt.mouse = "a"
vim.opt.expandtab = true
vim.opt.shiftwidth = 2
vim.opt.tabstop = 2
vim.opt.softtabstop = 2
-- Neovim's Python filetype would otherwise force four-space indentation.
vim.g.python_recommended_style = 0
