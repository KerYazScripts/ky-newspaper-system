-- Global Resource Tables
Framework = {}
Target = {}

-- Initialize Framework and Target
Citizen.CreateThread(function()
    -- Initial State
    local frameworkConfig = Config.Framework:lower()
    
    -- Detection Logic
    if frameworkConfig == "auto" then
        if GetResourceState('qb-core') == 'started' then
            Framework.Type = "QBCore"
        elseif GetResourceState('qbox') == 'started' then
            Framework.Type = "QBox"
        elseif GetResourceState('es_extended') == 'started' then
            Framework.Type = "ESX"
        else
            Framework.Type = "Standalone"
        end
    else
        if frameworkConfig == "qb-core" or frameworkConfig == "qb" then
            Framework.Type = "QBCore"
        elseif frameworkConfig == "esx" then
            Framework.Type = "ESX"
        elseif frameworkConfig == "qbox" then
            Framework.Type = "QBox"
        else
            Framework.Type = "Standalone"
        end
    end

    -- Target Detection
    if Config.Target == "auto" then
        if GetResourceState('ox_target') == 'started' then
            Target.Type = "ox_target"
        elseif GetResourceState('qb-target') == 'started' then
            Target.Type = "qb-target"
        elseif GetResourceState('ky-target') == 'started' then
            Target.Type = "ky-target"
        else
            Target.Type = "none"
        end
    else
        Target.Type = Config.Target
    end

    print("^2[ky-newspaper] ^7Framework: ^5" .. Framework.Type .. "^7 | Target: ^5" .. (Target.Type or "none") .. "^7")

    -- Shared Interface Setup
    if IsDuplicityVersion() then -- Server Side
        if Framework.Type == "QBCore" then
            Framework.Object = exports['qb-core']:GetCoreObject()
            Framework.GetPlayer = function(src) return Framework.Object.Functions.GetPlayer(src) end
            Framework.HasPermission = function(src, perm) 
                -- 1. Standard QBCore Function Check
                if Framework.Object.Functions.HasPermission(src, perm) then return true end
                if Framework.Object.Functions.HasPermission(src, "god") then return true end
                
                -- 2. Player Data Table Check (for different QB versions)
                local xPlayer = Framework.GetPlayer(src)
                if xPlayer and xPlayer.PlayerData then
                    local pPerm = xPlayer.PlayerData.permission
                    local pGroup = xPlayer.PlayerData.group
                    if pPerm == perm or pPerm == "god" or pGroup == perm or pGroup == "god" then return true end
                end

                -- 3. Direct Export Check
                local success, result = pcall(function() return exports['qb-core']:GetPermission(src) end)
                if success and (result == perm or result == "god") then return true end
                
                -- 4. Server Ace Check (Fallback)
                return IsPlayerAceAllowed(src, "command."..perm) or IsPlayerAceAllowed(src, "command.god")
            end
            Framework.Notify = function(src, msg, type) TriggerClientEvent('QBCore:Notify', src, msg, type) end
            Framework.RegisterCommand = function(name, help, cb, perm)
                Framework.Object.Commands.Add(name, help, {}, false, function(source, args)
                    cb(source, args)
                end, perm)
            end
            Framework.GetIdentifier = function(src)
                local p = Framework.GetPlayer(src)
                return p and p.PlayerData.citizenid or nil
            end

        elseif Framework.Type == "QBox" then
            Framework.GetPlayer = function(src) return exports.qbx_core:GetPlayer(src) end
            Framework.HasPermission = function(src, perm) return exports.qbx_core:HasGroup(src, perm) -- simplified qbox check
            end
            Framework.Notify = function(src, msg, type) exports.qbx_core:Notify(src, msg, type) end
            Framework.RegisterCommand = function(name, help, cb, perm)
                lib.addCommand(name, { help = help, params = {}, restricted = perm }, function(source, args)
                    cb(source, args)
                end)
            end
            Framework.GetIdentifier = function(src)
                local p = Framework.GetPlayer(src)
                return p and p.PlayerData.citizenid or nil
            end

        elseif Framework.Type == "ESX" then
            Framework.Object = exports['es_extended']:getSharedObject()
            Framework.GetPlayer = function(src) return Framework.Object.GetPlayerFromId(src) end
            Framework.HasPermission = function(src, perm) 
                local xPlayer = Framework.GetPlayer(src)
                return xPlayer and (xPlayer.getGroup() == perm or xPlayer.getGroup() == "superadmin")
            end
            Framework.Notify = function(src, msg, type) TriggerClientEvent('esx:showNotification', src, msg) end
            Framework.RegisterCommand = function(name, help, cb, perm)
                Framework.Object.RegisterCommand(name, perm, function(xPlayer, args, showError)
                    cb(xPlayer.source, args)
                end, true, {help = help, validate = false, arguments = {}})
            end
            Framework.GetIdentifier = function(src)
                local p = Framework.GetPlayer(src)
                return p and p.getIdentifier() or nil
            end

        else -- Standalone
            Framework.GetPlayer = function(src) return { source = src } end
            Framework.HasPermission = function(src, perm) return IsPlayerAceAllowed(src, "command."..perm) end
            Framework.Notify = function(src, msg, type) print("Notification ["..src.."]: "..msg) end
            Framework.RegisterCommand = function(name, help, cb, perm)
                RegisterCommand(name, function(source, args)
                    if source == 0 or Framework.HasPermission(source, perm) then
                        cb(source, args)
                    end
                end, false)
            end
            Framework.GetIdentifier = function(src)
                return GetPlayerIdentifier(src, 0)
            end

        end
    else -- Client Side
        if Framework.Type == "QBCore" then
            Framework.Object = exports['qb-core']:GetCoreObject()
            Framework.Notify = function(msg, type) TriggerEvent('QBCore:Notify', msg, type) end
        elseif Framework.Type == "QBox" then
            Framework.Notify = function(msg, type) exports.qbx_core:Notify(msg, type) end
        elseif Framework.Type == "ESX" then
            Framework.Object = exports['es_extended']:getSharedObject()
            Framework.Notify = function(msg, type) TriggerEvent('esx:showNotification', msg) end
        else
            Framework.Notify = function(msg, type)
                SetTextComponentFormat("STRING")
                AddTextComponentString(msg)
                DisplayHelpTextFromStringLabel(0, 0, 1, -1)
            end
        end
    end
end)

-- Global Target Helpers
function Target.AddTargetModel(models, options)
    if not Target.Type or Target.Type == "none" then return end
    if Target.Type == "ox_target" then
        exports.ox_target:addModel(models, options)
    else
        local targetName = (Target.Type == "qb-target" or Target.Type == "ky-target") and Target.Type or "qb-target"
        exports[targetName]:AddTargetModel(models, { options = options, distance = Config.Distance })
    end
end
