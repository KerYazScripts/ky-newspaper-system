Target = {}
Target.Type = "none"

local function GetTargetType()
    if Config.Target ~= "auto" then return Config.Target end
    
    if GetResourceState('ox_target') == 'started' then
        return "ox_target"
    elseif GetResourceState('qb-target') == 'started' then
        return "qb-target"
    elseif GetResourceState('ky-target') == 'started' then
        return "ky-target"
    end
    
    return "none"
end

Citizen.CreateThread(function()
    Target.Type = GetTargetType()
end)

function Target.AddTargetModel(models, options)
    if Target.Type == "ox_target" then
        exports.ox_target:addModel(models, options)
    elseif Target.Type == "qb-target" then
        exports['qb-target']:AddTargetModel(models, {
            options = options,
            distance = Config.Distance
        })
    elseif Target.Type == "ky-target" then
        exports['ky-target']:AddTargetModel(models, {
            options = options,
            distance = Config.Distance
        })
    end
end

-- This can be used to remove the target if needed
function Target.RemoveTargetModel(models, labels)
    if Target.Type == "ox_target" then
        exports.ox_target:removeModel(models, labels)
    elseif Target.Type == "qb-target" then
        exports['qb-target']:RemoveTargetModel(models, labels)
    elseif Target.Type == "ky-target" then
        exports['ky-target']:RemoveTargetModel(models, labels)
    end
end
