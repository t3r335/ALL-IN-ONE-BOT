const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');

module.exports = async (client, config, colors) => {
    const commandsPath = path.join(__dirname, '../commands');
    const commandFolders = fs.readdirSync(commandsPath);
    const enabledCommandFolders = commandFolders.filter(folder => config.categories[folder]);

    const commands = [];
    const inappropriateCommands = ['hentai', 'nsfw', 'adult', 'troll'];

    for (const folder of enabledCommandFolders) {
        const commandFiles = fs.readdirSync(path.join(commandsPath, folder)).filter(file => file.endsWith('.js'));

        for (const file of commandFiles) {
            // تخطي الأوامر غير المناسبة
            const commandName = file.replace('.js', '');
            if (inappropriateCommands.some(inappropriate => commandName.includes(inappropriate))) {
                console.log(`${colors.yellow}تم تخطي الأمر غير المناسب: ${commandName}${colors.reset}`);
                continue;
            }

            const command = require(path.join(commandsPath, folder, file));
            client.commands.set(command.data.name, command);
            commands.push(command.data.toJSON());
        }
    }

    // تحميل الأوامر الإضافية مع التصفية
    const excessCommandsPath = path.join(__dirname, '../excesscommands');
    if (fs.existsSync(excessCommandsPath)) {
        const excessFolders = fs.readdirSync(excessCommandsPath).filter(folder => 
            !inappropriateCommands.includes(folder) && 
            fs.statSync(path.join(excessCommandsPath, folder)).isDirectory()
        );

        for (const folder of excessFolders) {
            if (config.disabledCommands && config.disabledCommands[folder]) continue;

            const commandFiles = fs.readdirSync(path.join(excessCommandsPath, folder)).filter(file => file.endsWith('.js'));

            for (const file of commandFiles) {
                try {
                    const command = require(path.join(excessCommandsPath, folder, file));
                    if (command.data) {
                        client.commands.set(command.data.name, command);
                        commands.push(command.data.toJSON());
                    }
                } catch (error) {
                    console.log(`${colors.red}خطأ في تحميل الأمر ${file}: ${error.message}${colors.reset}`);
                }
            }
        }
    }

    // ✅ Register commands to Discord
    const rest = new REST({ version: '10' }).setToken(process.env.TOKEN || config.token);

    try {
        const registeredCommands = await rest.get(
            Routes.applicationCommands(client.user.id)
        );

        console.log('\n' + '─'.repeat(40));
        console.log(`${colors.yellow}${colors.bright}⚡ SLASH COMMANDS${colors.reset}`);
        console.log('─'.repeat(40));

        if (registeredCommands.length !== commands.length) {
            console.log(`${colors.red}[ LOADER ]${colors.reset} ${colors.green}Loading Slash Commands 🛠️${colors.reset}`);
        }

        await rest.put(
            Routes.applicationCommands(client.user.id),
            { body: commands }
        );

        console.log(`${colors.red}[ LOADER ]${colors.reset} ${colors.green}Successfully Loaded Slash Commands ✅${colors.reset}`);
    } catch (error) {
        console.log(`${colors.red}[ ERROR ]${colors.reset} ${colors.red}${error}${colors.reset}`);
    }
};