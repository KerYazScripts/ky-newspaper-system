# KY-NEWSPAPER | Los Santos Gazette - Interactive Newspaper System

A modern, sleek, and fully manageable newspaper system. It allows players on your server to read news from newspaper stands across the map and enables admins to dynamically create newspapers from within the game.

## 🚀 Features

- **Multi-Framework Support:** Compatible with QBCore, ESX, Qbox, and Standalone.
- **Dynamic Admin Panel:** Add, delete, and edit news in-game using the `/newsadmin` command.
- **Smart Drag & Drop:** Click to select news and move them into empty slots or on top of other news.
- **Automatic Cleanup:** Automatically removes news older than 2 days from the database.
- **Target Support:** Fully compatible with `qb-target`, `ox_target`, and `ky-target`.
- **Advanced Image Support:** Automatically converts Imgur and Google Drive links directly into image format.
- **Premium UI:** Modern interface with blur effects, animations, and full customizability.

## 📦 Requirements

- `oxmysql` (If SQL storage is used)
- One of the compatible Target systems (Optional, classic "E" key support is available)

## 🛠️ Installation

1.  Place the `ky-newspaper` folder into your server's `resources` directory.
2.  If you use SQL, run the `ky_newspaper.sql` file in your database.
3.  Open `config.lua` and adjust the settings (Framework, Target, DB Type) according to your system.
4.  Add `ensure ky-newspaper` to your `server.cfg`.
5.  Start your server.

## 🎮 Usage

- **Players:** Approach newspaper stands on the map and use the "Read Newspaper" option or press the "E" key.
- **Admins:** Open the management panel by typing `/newsadmin`.
    - **Add News:** Publish your news by entering a title, content, and image link in the "Add News" tab.
    - **Move News:** Click on a news item once (it will glow blue), then click on a green flashing area where you want to move it.
    - **Delete News:** Click the red "X" button in the top right of the news item.
- **Permissions:** Administer journalist permissions using `/newsperm [ID]`.

## 📝 Language Support

The interface is fully localized in English. Player prompts and target labels can be adjusted via `config.lua`.

---
**Developer:** Antigravity (KY Scripts)
**Version:** 1.0.0
