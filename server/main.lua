local ONE_HOUR = 3600 * 1000 -- ms
local ONE_DAY = 24 * ONE_HOUR
local EXPIRATION_TIME = 2 * ONE_DAY -- 2 Days
local WhitelistedJournalists = {} -- [identifier] = true

local function CleanupOldNews(newsData)
    local allNews = json.decode(newsData)
    if not allNews then return "[]" end

    local currentTime = os.time() * 1000 -- ms
    local validPages = {}
    local totalModules = 0
    local MAX_MODULES = 20 -- User requested ~15-20 modules

    for pIdx, page in ipairs(allNews) do
        local newRows = {}
        for rIdx, row in ipairs(page.rows or {}) do
            local newModules = {}
            for mIdx, mod in ipairs(row.modules or {}) do
                -- Keep news if it's not older than 2 days (EXPIRATION_TIME)
                local createdAt = mod.created_at or currentTime
                if (currentTime - createdAt) < EXPIRATION_TIME then
                    table.insert(newModules, mod)
                end
            end
            
            if #newModules > 0 then
                row.modules = newModules
                table.insert(newRows, row)
            end
        end
        
        -- If there are valid news items, keep the page (Page limit removed)
        if #newRows > 0 then 
            page.rows = newRows
            table.insert(validPages, page)
        end
    end

    return json.encode(validPages, {indent = true})
end

local function GetNews(cb)
    if Config.Database == "sql" then
        exports.oxmysql:scalar('SELECT data FROM ky_newspaper WHERE id = 1', {}, function(result)
            local cleanData = CleanupOldNews(result or "[]")
            if cb then cb(cleanData) end
        end)
    else
        local path = GetResourcePath(GetCurrentResourceName()) .. "/data/news.json"
        local file = io.open(path, "r")
        local content = "[]"
        if file then
            content = file:read("*a")
            file:close()
        end
        local cleanData = CleanupOldNews(content)
        if cb then cb(cleanData) end
    end
end

local function SaveNews(data, cb)
    local encoded = json.encode(data, {indent = true})
    
    if Config.Database == "sql" then
        exports.oxmysql:update('INSERT INTO ky_newspaper (id, data) VALUES (1, ?) ON DUPLICATE KEY UPDATE data = ?', {encoded, encoded}, function(affectedRows)
            if cb then cb(affectedRows ~= nil) end
        end)
    else
        local path = GetResourcePath(GetCurrentResourceName()) .. "/data/news.json"
        local file = io.open(path, "w+")
        local success = false
        if file then
            file:write(encoded)
            file:close()
            success = true
        else
            print("^1[ky-newspaper] ERROR: ^7'data/news.json' cannot be written! Check folder permissions.")
        end
        if cb then cb(success) end
    end
end

-- Database Table Setup (Only for SQL mode)
if Config.Database == "sql" then
    Citizen.CreateThread(function()
        exports.oxmysql:query([[
            CREATE TABLE IF NOT EXISTS `ky_newspaper` (
                `id` INT(11) NOT NULL DEFAULT '1',
                `data` LONGTEXT NULL DEFAULT NULL COLLATE 'utf8mb4_general_ci',
                PRIMARY KEY (`id`) USING BTREE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
        ]])
    end)
end

-- Wait for Framework shared to initialize
Citizen.CreateThread(function()
    while not Framework or not Framework.RegisterCommand do Citizen.Wait(100) end
    
    print("^2[ky-newspaper] ^7Server-side logic connected to: ^5" .. Framework.Type .. "^7")

    -- Main Admin Command
    Framework.RegisterCommand("newsadmin", "Newspaper Admin Panel", function(source, args)
        local src = source
        local isJournalist = false
        
        -- Check Admin Perms
        if Framework.HasPermission(src, "admin") or Framework.HasPermission(src, "god") then
            isJournalist = true
        else
            -- Check Whitelist
            local identifier = Framework.GetIdentifier(src)
            if identifier and WhitelistedJournalists[identifier] then
                isJournalist = true
            end
        end

        if isJournalist then
            TriggerClientEvent("ky-newspaper:client:OpenAdminMenu", src)
        else
            Framework.Notify(src, "You do not have permission to open this panel!", "error")
        end
    end, "user") -- Default to user, manual check inside

    -- Whitelist Management Command (Admin Only)
    Framework.RegisterCommand("newsperm", "Give/Take Journalist Permission (Admin Only)", function(source, args)
        local src = source
        if not args[1] then 
            Framework.Notify(src, "Usage: /newsperm [ID]", "error")
            return 
        end

        local targetId = tonumber(args[1])
        local targetPlayer = Framework.GetPlayer(targetId)
        
        if not targetPlayer then
            Framework.Notify(src, "Player not found!", "error")
            return
        end

        local identifier = Framework.GetIdentifier(targetId)
        if not identifier then return end

        if WhitelistedJournalists[identifier] then
            WhitelistedJournalists[identifier] = nil
            Framework.Notify(src, "Permission revoked for ID " .. targetId, "success")
            Framework.Notify(targetId, "Your journalist permission has been revoked.", "error")
        else
            WhitelistedJournalists[identifier] = true
            Framework.Notify(src, "Journalist permission granted to ID " .. targetId, "success")
            Framework.Notify(targetId, "Journalist permission granted! You can now use /newsadmin.", "success")
        end
    end, "admin")

end)


-- Fetch News Data
RegisterNetEvent('ky-newspaper:server:GetNews', function()
    local src = source
    GetNews(function(newsData)
        TriggerClientEvent('ky-newspaper:client:ReceiveNews', src, json.decode(newsData))
    end)
end)

-- Save News Data (Admin Only)
RegisterNetEvent('ky-newspaper:server:SaveNews', function(data)
    local src = source
    local hasPerm = Framework.HasPermission(src, "admin") or Framework.HasPermission(src, "god")
    
    if not hasPerm then
        local identifier = Framework.GetIdentifier(src)
        if identifier and WhitelistedJournalists[identifier] then
            hasPerm = true
        end
    end
    
    if hasPerm then

        if not data or type(data) ~= "table" then
            return
        end

        local totalItems = 0
        for _, page in ipairs(data) do
            for _, row in ipairs(page.rows or {}) do
                totalItems = totalItems + #row.modules
            end
        end

        SaveNews(data, function(success)
            if success then
                Framework.Notify(src, "Newspaper successfully saved (" .. totalItems .. " News)", "success")
                TriggerClientEvent('ky-newspaper:client:NewsSaved', -1, data)
            else
                Framework.Notify(src, "Write Error! Data could not be saved.", "error")
            end
        end)
    else
        local group = "Unknown"
        if Framework.Type == "QBCore" then
            local p = Framework.GetPlayer(src)
            group = p and p.PlayerData.permission or "None"
        end
        print("^1[ky-newspaper] [UNAUTHORIZED] ^7Source: " .. src .. " | Group: " .. group)
        Framework.Notify(src, "You do not have permission for this action!", "error")
    end
end)
