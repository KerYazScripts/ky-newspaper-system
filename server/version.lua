local currentVersion = GetResourceMetadata(GetCurrentResourceName(), 'version', 0)
local resourceName = "ky-newspaper"
-- [IMPORTANT] Paste your own GitHub raw file link here. The file content should only be the version number like '1.0.0'.
local githubRawUrl = "https://raw.githubusercontent.com/keremizm55/KY-Scripts-Version/main/ky-newspaper-version.txt" 

Citizen.CreateThread(function()
    PerformHttpRequest(githubRawUrl, function(errorCode, resultData, resultHeaders)
        if errorCode ~= 200 or not resultData then
            print("^1[ky-newspaper] Version check failed! (Error Code: " .. tostring(errorCode) .. ")^7")
            return
        end

        local data = resultData:gsub("\n", ""):gsub("\r", ""):gsub(" ", "") -- Cleaning
        if data ~= currentVersion then
            print("^3----------------------------------------------------------------------^7")
            print("^3[ky-newspaper] NEW UPDATE AVAILABLE!^7")
            print("^7Current Version: ^1" .. currentVersion .. "^7")
            print("^7New Version: ^2" .. data .. "^7")
            print("^7Please update via Tebex Keymaster.^7")
            print("^3----------------------------------------------------------------------^7")
        else
            print("^2[ky-newspaper] Script is up to date (" .. currentVersion .. ").^7")
        end
    end, "GET")
end)
