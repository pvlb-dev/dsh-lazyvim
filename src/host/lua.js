/** Fixed Lua sent to Neovim. All inputs arrive as Lua `...` arguments. */

export const READ_LUA = String.raw`
local function truncate(s, n)
  s = tostring(s or "")
  if #s > n then return s:sub(1, n), true end
  return s, false
end

local function buf_path(buf)
  local name = vim.api.nvim_buf_get_name(buf)
  if name == nil or name == "" then return "" end
  local absolute = vim.fn.fnamemodify(name, ":p")
  local ok, resolved = pcall(vim.fn.resolve, absolute)
  if ok and resolved ~= "" then return resolved end
  return absolute
end

local buf = vim.api.nvim_get_current_buf()
local win = vim.api.nvim_get_current_win()
local mode = vim.api.nvim_get_mode().mode
local cursor = vim.api.nvim_win_get_cursor(win)
local selection = nil

if mode == "v" or mode == "V" or mode == "\22" then
  local vpos = vim.fn.getpos("v")
  local cpos = vim.fn.getpos(".")
  local smode = vim.fn.visualmode()
  if smode == "" then smode = mode end
  if smode ~= "" then
    local ok, region = pcall(vim.fn.getregion, vpos, cpos, { type = smode })
    if ok then
      local text
      if type(region) == "table" then text = table.concat(region, "\n") else text = tostring(region) end
      local clipped, truncated = truncate(text, 20000)
      selection = {
        mode = smode,
        start_line = math.min(vpos[2], cpos[2]),
        end_line = math.max(vpos[2], cpos[2]),
        start_col = vpos[3],
        end_col = cpos[3],
        text = clipped,
        truncated = truncated,
      }
    end
  end
end

local current_line = ""
local ok_line, line = pcall(vim.api.nvim_buf_get_lines, buf, cursor[1] - 1, cursor[1], false)
if ok_line and line[1] ~= nil then current_line = line[1] end

local diagnostics = {}
local total_diagnostics = 0
if vim.diagnostic ~= nil then
  local ok_diag, diags = pcall(vim.diagnostic.get, buf)
  if ok_diag then
    total_diagnostics = #diags
    for i = 1, math.min(total_diagnostics, 20) do
      local d = diags[i]
      local msg = truncate(d.message, 600)
      diagnostics[#diagnostics + 1] = {
        line = (d.lnum or 0) + 1,
        col = (d.col or 0) + 1,
        severity = d.severity,
        message = msg,
        source = d.source,
      }
    end
  end
end

local result = {
  path = buf_path(buf),
  modified = vim.bo[buf].modified,
  filetype = vim.bo[buf].filetype,
  mode = mode,
  cursor = { line = cursor[1], col = cursor[2] + 1 },
  line_count = vim.api.nvim_buf_line_count(buf),
  current_line = current_line,
  selection = selection,
  diagnostics = diagnostics,
  diagnostic_total = total_diagnostics,
}
return vim.json.encode(result)
`

export const NOTIFY_LUA = String.raw`
local path, start_line, end_line, col = ...

local function same_path(a, b)
  if a == nil or a == "" or b == nil or b == "" then return false end
  local ra = vim.fn.resolve(vim.fn.fnamemodify(a, ":p"))
  local rb = vim.fn.resolve(vim.fn.fnamemodify(b, ":p"))
  return ra == rb
end

local target = nil
for _, b in ipairs(vim.api.nvim_list_bufs()) do
  if vim.api.nvim_buf_is_loaded(b) then
    local name = vim.api.nvim_buf_get_name(b)
    if same_path(name, path) then target = b; break end
  end
end

local lines = {}
local total = nil
if target ~= nil then
  total = vim.api.nvim_buf_line_count(target)
  if end_line == nil then end_line = math.min(total, start_line + 79) end
  end_line = math.min(total, end_line)
  if end_line >= start_line then
    lines = vim.api.nvim_buf_get_lines(target, start_line - 1, end_line, false)
  end
else
  local file, err = io.open(path, "r")
  if file == nil then error(tostring(err or "file is not readable")) end
  if end_line == nil then end_line = start_line + 79 end
  local current = 0
  for line in file:lines() do
    current = current + 1
    if current >= start_line then
      lines[#lines + 1] = line
      if current >= end_line or #lines >= 400 then break end
    end
  end
  file:close()
end

local preview = _G.__dsh_lazyvim_preview
if preview ~= nil then
  if preview.win ~= nil and vim.api.nvim_win_is_valid(preview.win) then
    pcall(vim.api.nvim_win_close, preview.win, true)
  end
  if preview.buf ~= nil and vim.api.nvim_buf_is_valid(preview.buf) then
    pcall(vim.api.nvim_buf_delete, preview.buf, { force = true })
  end
  _G.__dsh_lazyvim_preview = nil
end

local pbuf = vim.api.nvim_create_buf(false, true)
vim.bo[pbuf].buftype = "nofile"
vim.bo[pbuf].bufhidden = "wipe"
vim.bo[pbuf].swapfile = false
vim.bo[pbuf].modifiable = true
vim.api.nvim_buf_set_lines(pbuf, 0, -1, false, #lines > 0 and lines or { "(no lines in this range)" })
vim.bo[pbuf].modifiable = false

local ft = ""
if target ~= nil then
  ft = vim.bo[target].filetype
else
  local ok_ft, detected = pcall(vim.filetype.match, { filename = path })
  if ok_ft and detected ~= nil then ft = detected end
end
if ft ~= "" then vim.bo[pbuf].filetype = ft end

local ok_text, path_text = pcall(vim.fn.fnamemodify, path, ":.")
if not ok_text or path_text == nil or path_text == "" then path_text = path end
local title = path_text .. ":" .. tostring(start_line)

local columns = vim.o.columns
local rows = vim.o.lines
local width = math.max(20, math.min(math.floor(columns * 0.6), columns - 4, 100))
local height = math.max(3, math.min(#lines, rows - 4, 30))
local win = vim.api.nvim_open_win(pbuf, false, {
  relative = "editor",
  width = width,
  height = height,
  row = 1,
  col = math.max(0, columns - width - 2),
  style = "minimal",
  border = "rounded",
  title = title,
  title_pos = "left",
  focusable = false,
  noautocmd = true,
})
vim.wo[win].wrap = true
vim.wo[win].linebreak = true
vim.wo[win].number = true
vim.wo[win].signcolumn = "no"
vim.wo[win].winhl = "Normal:NormalFloat,FloatBorder:FloatBorder"
if #lines > 0 then
  local ns = vim.api.nvim_create_namespace("dsh-lazyvim-preview")
  pcall(vim.api.nvim_buf_add_highlight, pbuf, ns, "Visual", 0, 0, -1)
end
_G.__dsh_lazyvim_preview = { win = win, buf = pbuf }

return vim.json.encode({
  shown = true,
  path = path,
  line = start_line,
  end_line = end_line,
  col = col,
  visible_lines = #lines,
})
`

export const SHOW_LUA = String.raw`
local path, line, end_line, col = ...

local function close_notify_preview()
  local preview = _G.__dsh_lazyvim_preview
  if preview == nil then return end
  if preview.win ~= nil and vim.api.nvim_win_is_valid(preview.win) then
    pcall(vim.api.nvim_win_close, preview.win, true)
  end
  if preview.buf ~= nil and vim.api.nvim_buf_is_valid(preview.buf) then
    pcall(vim.api.nvim_buf_delete, preview.buf, { force = true })
  end
  _G.__dsh_lazyvim_preview = nil
end

close_notify_preview()

local function same_path(a, b)
  if a == nil or a == "" or b == nil or b == "" then return false end
  local ra = vim.fn.resolve(vim.fn.fnamemodify(a, ":p"))
  local rb = vim.fn.resolve(vim.fn.fnamemodify(b, ":p"))
  return ra == rb
end

local target = nil
for _, b in ipairs(vim.api.nvim_list_bufs()) do
  if same_path(vim.api.nvim_buf_get_name(b), path) then target = b; break end
end
if target == nil then
  if vim.fn.filereadable(path) == 0 then error("file is not readable") end
  target = vim.fn.bufadd(path)
end
if not vim.api.nvim_buf_is_loaded(target) then
  local ok_load, load_err = pcall(vim.fn.bufload, target)
  if not ok_load then error(tostring(load_err or "file could not be loaded")) end
end
if not vim.api.nvim_buf_is_valid(target) then error("target buffer is unavailable") end

local total = vim.api.nvim_buf_line_count(target)
if line < 1 or line > total then
  error(string.format("line %d is outside the buffer's %d lines", line, total))
end
if end_line < line or end_line > total then
  error(string.format("range %d-%d is outside the buffer's %d lines", line, end_line, total))
end

-- Always use a fresh tab: the person's current tab, window, cursor, mode and
-- unsaved buffer state stay exactly where they were.
local opened = true
local ok_tab = pcall(vim.cmd, "tabnew")
if not ok_tab then error("could not open a new tab for the target buffer") end
local win = vim.api.nvim_get_current_win()
local blank = vim.api.nvim_win_get_buf(win)
vim.api.nvim_win_set_buf(win, target)
if blank ~= target and vim.api.nvim_buf_is_valid(blank)
  and vim.api.nvim_buf_get_name(blank) == "" and not vim.bo[blank].modified then
  pcall(vim.api.nvim_buf_delete, blank, { force = true })
end

local text = vim.api.nvim_buf_get_lines(target, line - 1, line, false)[1] or ""
local cursor_col = math.max(1, math.min(col or 1, #text + 1))
vim.api.nvim_win_set_cursor(win, { line, cursor_col - 1 })

local ns = vim.api.nvim_create_namespace("dsh-lazyvim-reveal")
local previous = _G.__dsh_lazyvim_reveal
if previous ~= nil and previous.buf ~= nil and vim.api.nvim_buf_is_valid(previous.buf) then
  pcall(vim.api.nvim_buf_clear_namespace, previous.buf, ns, 0, -1)
end

vim.api.nvim_set_hl(0, "DshLazyVimReveal", { link = "Visual", default = true })
local end_row = end_line
local end_col = 0
if end_line >= total then
  local last = vim.api.nvim_buf_get_lines(target, end_line - 1, end_line, false)[1] or ""
  end_row = end_line - 1
  end_col = #last
end
local mark_id = vim.api.nvim_buf_set_extmark(target, ns, line - 1, 0, {
  end_row = end_row,
  end_col = end_col,
  hl_group = "DshLazyVimReveal",
  hl_eol = true,
  priority = 200,
  sign_text = "▶",
  sign_hl_group = "DshLazyVimReveal",
})
_G.__dsh_lazyvim_reveal = { buf = target, id = mark_id }

return vim.json.encode({
  path = vim.fn.resolve(vim.fn.fnamemodify(path, ":p")),
  line = line,
  end_line = end_line,
  col = cursor_col,
  opened = opened,
  focused = true,
  marked = true,
  window = win,
  tab = vim.api.nvim_get_current_tabpage(),
  cursor = { line = line, col = cursor_col },
  total_lines = total,
})
`

export const EDIT_LUA = String.raw`
local path, start_line, end_line, replacement = ...

local function same_path(a, b)
  if a == nil or a == "" or b == nil or b == "" then return false end
  local ra = vim.fn.resolve(vim.fn.fnamemodify(a, ":p"))
  local rb = vim.fn.resolve(vim.fn.fnamemodify(b, ":p"))
  return ra == rb
end

local target = nil
for _, b in ipairs(vim.api.nvim_list_bufs()) do
  local name = vim.api.nvim_buf_get_name(b)
  if same_path(name, path) then target = b; break end
end

local loaded = true
if target == nil then
  if vim.fn.filereadable(path) == 0 then error("file is not readable") end
  target = vim.fn.bufadd(path)
  vim.fn.bufload(target)
end
if not vim.api.nvim_buf_is_loaded(target) then
  vim.fn.bufload(target)
  loaded = false
end

local line_count = vim.api.nvim_buf_line_count(target)
if start_line < 1 or end_line < start_line or end_line > line_count then
  error(string.format("range %d-%d is outside the buffer's %d lines", start_line, end_line, line_count))
end
if not vim.bo[target].modifiable then error("target buffer is not modifiable") end

local before = vim.api.nvim_buf_get_lines(target, start_line - 1, end_line, false)
local tick_before = vim.api.nvim_buf_get_changedtick(target)
vim.api.nvim_buf_set_lines(target, start_line - 1, end_line, false, replacement)
local tick_after = vim.api.nvim_buf_get_changedtick(target)
local after = vim.api.nvim_buf_get_lines(target, start_line - 1, start_line - 1 + #replacement, false)

local visible = false
for _, win in ipairs(vim.api.nvim_list_wins()) do
  if vim.api.nvim_win_get_buf(win) == target then visible = true; break end
end
local opened = false
if not visible then
  local ok_tab = pcall(vim.cmd, "tabnew")
  if ok_tab then
    local blank = vim.api.nvim_get_current_buf()
    vim.api.nvim_win_set_buf(0, target)
    if blank ~= target and vim.api.nvim_buf_is_valid(blank) then
      pcall(vim.api.nvim_buf_delete, blank, { force = true })
    end
    opened = true
    visible = true
  end
end

return vim.json.encode({
  path = vim.fn.resolve(vim.fn.fnamemodify(path, ":p")),
  start_line = start_line,
  end_line = end_line,
  removed = before,
  added = after,
  modified = vim.bo[target].modified,
  changedtick = tick_after,
  tick_before = tick_before,
  opened = opened,
  visible = visible,
  loaded = loaded,
})
`


export const EXEC_LUA = String.raw`
local command = ...
local ok, result = pcall(vim.api.nvim_exec2, command, { output = true })
if not ok then
  return vim.json.encode({ ok = false, error = tostring(result), output = "" })
end
return vim.json.encode({ ok = true, output = result.output or "" })
`

export const KEYSEND_LUA = String.raw`
local keys = ...
local expanded = vim.api.nvim_replace_termcodes(keys, true, true, true)

-- which-key adds prefix mappings such as "g" that consume a following key
-- when a whole sequence is fed at once. Detach its trigger mappings while the
-- batch is processed, then put them back.
local triggers = package.loaded["which-key.triggers"]
local saved = {}
if type(triggers) == "table" and type(triggers._triggers) == "table"
  and type(triggers.del) == "function" and type(triggers.add) == "function" then
  local buf = vim.api.nvim_get_current_buf()
  for _, trigger in pairs(triggers._triggers) do
    if trigger.buf == buf or trigger.buf == 0 then
      saved[#saved + 1] = trigger
    end
  end
  for _, trigger in ipairs(saved) do
    pcall(triggers.del, trigger)
  end
else
  triggers = nil
end

local ok, err = pcall(vim.api.nvim_feedkeys, expanded, "mx", false)
if triggers then
  for _, trigger in ipairs(saved) do
    pcall(triggers.add, trigger)
  end
end
if not ok then
  return vim.json.encode({ ok = false, error = tostring(err) })
end
return vim.json.encode({ ok = true, bytes = #expanded })
`
