Config = {}

-- Framework Options: 
-- "qb-core"   : QBCore Framework (Default)
-- "esx"       : ESX Framework
-- "qbox"      : Qbox Framework
-- "standalone": No Framework
-- "auto"      : Auto detect
Config.Framework = "qb-core"

-- Database System: "json" (data/news.json) or "sql" (oxmysql)
Config.Database = "sql"

-- Target System: "auto", "qb-target", "ox_target", "ky-target", "none"
Config.Target = "auto" 

-- Newspaper Models
Config.NewspaperModels = {
    "prop_news_disp_01a",
    "prop_news_disp_02a",
    "prop_news_disp_02b",
    "prop_news_disp_03a",
    "prop_news_disp_05a",
    "prop_news_disp_06a",
    "prop_newspaper_01a",
    "prop_newspaper_02a",
    "prop_news_stand_01a",
    "prop_news_stand_01b",
    "prop_news_stand_01c"
}

-- Interaction Distance
Config.Distance = 2.5

-- Text Settings
Config.Locales = {
    ['read_newspaper'] = "Press [~g~E~s~] to read the newspaper.",
    ['target_read'] = "Read Newspaper",
}

-- Fallback to loop if target is not found or "none"
Config.UseLoopFallback = false
