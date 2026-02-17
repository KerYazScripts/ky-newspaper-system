fx_version 'cerulean'
game 'gta5'

author 'Antigravity'
description 'Los Santos Gazette - Interactive Newspaper System'
version '1.0.0'

ui_page 'html/index.html'

files {
    'html/index.html',
    'html/style.css',
    'html/script.js'
}

shared_scripts {
    'config.lua',
    'shared/framework.lua'
}

client_scripts {
    'client/main.lua'
}

lua54 'yes'

server_scripts {
    'server/main.lua',
    'server/version.lua'
}

escrow_ignore {
    'config.lua',
    'shared/*.lua',
    'html/*.js',
    'html/*.css',
    'html/*.html'
}
