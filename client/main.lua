local isOpen = false

-- Initialize Target or Loop
Citizen.CreateThread(function()
    -- Wait until Target table is loaded AND Type is set
    while not Target or Target.Type == nil do 
        Citizen.Wait(200) 
    end
    
    if Target.Type ~= "none" then
        local options = {
            {
                name = 'read_newspaper',
                icon = 'fas fa-newspaper',
                label = Config.Locales['target_read'],
                action = function()
                    OpenNewspaper()
                end,
                onSelect = function()
                    OpenNewspaper()
                end
            }
        }
        Target.AddTargetModel(Config.NewspaperModels, options)
    end
end)

-- Interaction Loop (Fallback or Standalone)
local isTextShown = false
Citizen.CreateThread(function()
    while true do
        local sleep = 1000
        -- Wait for Global Target Table
        if Target and Target.Type ~= nil then
            -- Only run loop if Target is disabled/none OR explicitly requested as fallback
            if not isOpen and (Target.Type == "none" or Config.UseLoopFallback) then
                local playerPed = PlayerPedId()
                local playerCoords = GetEntityCoords(playerPed)
                local found = false
                
                for _, model in ipairs(Config.NewspaperModels) do
                    local modelHash = type(model) == "string" and GetHashKey(model) or model
                    local closestObj = GetClosestObjectOfType(playerCoords.x, playerCoords.y, playerCoords.z, Config.Distance, modelHash, false, false, false)
                    
                    if closestObj ~= 0 then
                        sleep = 0
                        found = true
                        DrawTextMessage(Config.Locales['read_newspaper'])
                        
                        if IsControlJustReleased(0, 38) then -- E key
                            HideTextMessage()
                            OpenNewspaper()
                        end
                        break
                    end
                end
                
                if not found then 
                    if isTextShown then HideTextMessage() end
                    sleep = 1000 
                end
            else
                if isTextShown then HideTextMessage() end
                sleep = 2000
            end
        else
            sleep = 500 -- Waiting for Framework/Target to init
        end
        Citizen.Wait(sleep)
    end
end)

function HideTextMessage()
    if Framework.Type == "QBCore" or Framework.Type == "QBox" then
        exports['qb-core']:HideText()
    end
    isTextShown = false
end

local currentNews = {}
local isAdminOpen = false

function OpenNewspaper()
    if isOpen then return end
    TriggerServerEvent('ky-newspaper:server:GetNews')
end

RegisterNetEvent('ky-newspaper:client:ReceiveNews', function(newsData)
    currentNews = newsData
    isOpen = true
    SendNUIMessage({
        type = "ui",
        status = true,
        news = currentNews,
        isAdmin = isAdminOpen
    })
    SetNuiFocus(true, true)
end)

RegisterNetEvent('ky-newspaper:client:OpenAdminMenu', function()
    if isOpen and isAdminOpen then
        CloseNewspaper()
    else
        isAdminOpen = true
        TriggerServerEvent('ky-newspaper:server:GetNews')
    end
end)

RegisterNetEvent('ky-newspaper:client:NewsSaved', function(newData)
    currentNews = newData
    SendNUIMessage({
        type = "updateNews",
        news = currentNews
    })
end)

RegisterNUICallback('close', function(data, cb)
    CloseNewspaper()
    cb('ok')
end)

function CloseNewspaper()
    isOpen = false
    isAdminOpen = false
    SendNUIMessage({
        type = "ui",
        status = false
    })
    SetNuiFocus(false, false)
end

RegisterNUICallback('saveNews', function(data, cb)
    TriggerServerEvent('ky-newspaper:server:SaveNews', data.news)
    cb('ok')
end)

function DrawTextMessage(msg)
    if Framework.Type == "QBCore" or Framework.Type == "QBox" then
        if not isTextShown then
            exports['qb-core']:DrawText(msg, 'left')
            isTextShown = true
        end
    else
        AddTextEntry('kyNewspaperPrompt', msg)
        BeginTextCommandDisplayHelp('kyNewspaperPrompt')
        EndTextCommandDisplayHelp(0, false, true, -1)
        isTextShown = true
    end
end

-- Key mapping for ESC
Citizen.CreateThread(function()
    while true do
        Citizen.Wait(5)
        if isOpen then
            if IsControlJustReleased(0, 200) then -- ESC
                SendNUIMessage({
                    type = "ui",
                    status = false
                })
                CloseNewspaper()
            end
        else
            Citizen.Wait(1000)
        end
    end
end)
