-- Welcome / info float for dsh-lazyvim.
--
-- The Host injects this file into every launch through `--cmd`, so existing
-- profiles get it without reseeding. It must never block or crash startup:
-- loading is wrapped by the launcher, and its own config I/O is fail-safe.

local M = {}

local state = { win = nil, buf = nil }
local startup_shown = false

local function config_path()
  return vim.fn.stdpath("config") .. "/dsh-lazyvim.json"
end

local function read_config(path)
  if vim.fn.filereadable(path) ~= 1 then
    return nil
  end
  local read_ok, lines = pcall(vim.fn.readfile, path)
  if not read_ok or type(lines) ~= "table" then
    return nil
  end
  local decode_ok, data = pcall(vim.json.decode, table.concat(lines, "\n"))
  if not decode_ok or type(data) ~= "table" or vim.islist(data) then
    return nil
  end
  return data
end

local function write_config(path, data)
  local dir = vim.fn.fnamemodify(path, ":h")
  pcall(vim.fn.mkdir, dir, "p")
  local encode_ok, text = pcall(vim.json.encode, data)
  if not encode_ok or type(text) ~= "string" then
    return false
  end
  local write_ok = pcall(vim.fn.writefile, { text }, path)
  return write_ok
end

function M.config_path()
  return config_path()
end

--- Missing or malformed config is treated as enabled (fail safe).
function M.enabled()
  local data = read_config(config_path())
  if data == nil then
    return true
  end
  return data.welcome ~= false
end

--- Persist the startup preference, preserving every other JSON field.
function M.set_enabled(enabled)
  local value = enabled and true or false
  local path = config_path()
  local data = read_config(path)
  if data == nil then
    data = {}
  end
  data.welcome = value
  local ok = write_config(path, data)
  return value, ok
end

function M.toggle()
  return M.set_enabled(not M.enabled())
end

--- Startup path: enabled, and only when a UI is attached.
function M.should_show(opts)
  local has_ui = opts and opts.has_ui
  if has_ui == nil then
    has_ui = #vim.api.nvim_list_uis() > 0
  end
  return has_ui and M.enabled()
end

local function welcome_lines(enabled)
  local toggle = enabled and "ON" or "OFF"
  return {
    "dsh-lazyvim is a DeepSeek Harness bundle that opens LazyVim in DSH's",
    "existing core terminal and links the agent to the same Neovim buffers.",
    "",
    "The agent can read, show, edit, execute and send keys in these buffers:",
    "vim_read  vim_notify  vim_show  vim_edit  vim_exec  vim_keysend",
    "lazyvim_health",
    "",
    "Projects",
    "  LazyVim      https://www.lazyvim.org",
    "  Neovim       https://neovim.io",
    "  dsh-lazyvim  https://git.pvlb.dev/dsh-plugins/dsh-lazyvim",
    "",
    "Not made by or affiliated with the LazyVim or Neovim authors.",
    "They are separate projects with their own licenses.",
    "",
    "Licenses",
    "  Plugin   https://git.pvlb.dev/dsh-plugins/dsh-lazyvim/src/branch/master/LICENSE",
    "  LazyVim  https://github.com/LazyVim/LazyVim/blob/main/LICENSE",
    "  Neovim   https://github.com/neovim/neovim/blob/master/LICENSE.txt",
    "",
    "t  Show on startup: " .. toggle,
    "gx  Open link under cursor      q / Esc  Close",
    ":DshLazyVimWelcome  Reopen this window",
  }
end

local function render(buf)
  local lines = welcome_lines(M.enabled())
  vim.bo[buf].modifiable = true
  vim.api.nvim_buf_set_lines(buf, 0, -1, false, lines)
  vim.bo[buf].modifiable = false
end

local function open_link()
  if state.win == nil or not vim.api.nvim_win_is_valid(state.win) then
    return
  end
  local buf = vim.api.nvim_win_get_buf(state.win)
  local cursor = vim.api.nvim_win_get_cursor(state.win)
  local line = vim.api.nvim_buf_get_lines(buf, cursor[1] - 1, cursor[1], false)[1] or ""
  local url = line:match("https?://[%w%-_%.%?%#%/%:%%~@%+]+")
  if url == nil then
    vim.notify("dsh-lazyvim: no link on this line", vim.log.levels.INFO)
    return
  end
  local ok, handle, err = pcall(vim.ui.open, url)
  if not ok then
    handle, err = nil, handle
  end
  if handle == nil then
    vim.notify(
      "dsh-lazyvim: could not open " .. url .. (err and (": " .. err) or ""),
      vim.log.levels.WARN
    )
  end
end

local function toggle_from_window()
  local _, ok = M.toggle()
  if not ok then
    vim.notify("dsh-lazyvim: could not save the Show on startup preference", vim.log.levels.WARN)
  end
  if state.buf ~= nil and vim.api.nvim_buf_is_valid(state.buf) then
    render(state.buf)
  end
end

local function set_keymaps(buf)
  local opts = { buffer = buf, nowait = true, silent = true }
  vim.keymap.set("n", "q", function() M.close() end, opts)
  vim.keymap.set("n", "<Esc>", function() M.close() end, opts)
  vim.keymap.set("n", "t", toggle_from_window, opts)
  vim.keymap.set("n", "gx", open_link, opts)
end

local function ensure_buffer()
  if state.buf ~= nil and vim.api.nvim_buf_is_valid(state.buf) then
    return state.buf
  end
  local buf = vim.api.nvim_create_buf(false, true)
  vim.bo[buf].buftype = "nofile"
  vim.bo[buf].bufhidden = "wipe"
  vim.bo[buf].swapfile = false
  vim.bo[buf].modifiable = false
  vim.bo[buf].filetype = "dsh-welcome"
  state.buf = buf
  set_keymaps(buf)
  return buf
end

local function window_height(lines, width)
  local total = 0
  for _, line in ipairs(lines) do
    local length = vim.fn.strdisplaywidth(line)
    total = total + math.max(1, math.ceil(length / math.max(1, width)))
  end
  return total
end

function M.show()
  if #vim.api.nvim_list_uis() == 0 then
    return false
  end
  local buf = ensure_buffer()
  render(buf)
  if state.win ~= nil and vim.api.nvim_win_is_valid(state.win) then
    vim.api.nvim_set_current_win(state.win)
    return true
  end

  local lines = vim.api.nvim_buf_get_lines(buf, 0, -1, false)
  local max_width = 0
  for _, line in ipairs(lines) do
    max_width = math.max(max_width, vim.fn.strdisplaywidth(line))
  end
  local columns, rows = vim.o.columns, vim.o.lines
  local width = math.min(math.max(max_width, 40), math.max(10, columns - 4))
  local height = math.min(window_height(lines, width), math.max(1, rows - 4))
  local row = math.max(0, math.floor((rows - height) / 2) - 1)
  local col = math.max(0, math.floor((columns - width) / 2))

  state.win = vim.api.nvim_open_win(buf, true, {
    relative = "editor",
    width = width,
    height = height,
    row = row,
    col = col,
    style = "minimal",
    border = "rounded",
    title = " dsh-lazyvim ",
    title_pos = "center",
    zindex = 60,
  })
  vim.wo[state.win].wrap = true
  vim.wo[state.win].number = false
  vim.wo[state.win].relativenumber = false
  vim.wo[state.win].cursorline = false
  vim.wo[state.win].signcolumn = "no"
  vim.wo[state.win].foldcolumn = "0"
  return true
end

function M.close()
  if state.win ~= nil and vim.api.nvim_win_is_valid(state.win) then
    vim.api.nvim_win_close(state.win, true)
  end
  state.win = nil
end

local function show_once()
  if startup_shown or not M.should_show() then
    return
  end
  startup_shown = true
  pcall(M.show)
end

local group = vim.api.nvim_create_augroup("DshLazyVimWelcome", { clear = true })
vim.api.nvim_create_autocmd("User", {
  group = group,
  pattern = "VeryLazy",
  once = true,
  callback = function()
    -- Let the dashboard paint before floating the welcome over it.
    vim.defer_fn(function() pcall(show_once) end, 100)
  end,
})
vim.api.nvim_create_autocmd("VimEnter", {
  group = group,
  once = true,
  callback = function()
    -- Fallback for profiles where LazyVim's VeryLazy never fires.
    vim.defer_fn(function() pcall(show_once) end, 3000)
  end,
})

vim.api.nvim_create_user_command("DshLazyVimWelcome", function()
  pcall(M.show)
end, { desc = "Show the dsh-lazyvim welcome", force = true })

return M
