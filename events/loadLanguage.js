
const fs = require('fs');
const path = require('path');
const config = require('../config.json');

module.exports = {
    name: 'ready',
    once: false,
    execute(client) {
        // تحميل اللغة المحددة في الإعدادات
        const language = config.language || 'en';
        const languagePath = path.join(__dirname, '..', 'languages', `${language}.js`);
        
        if (fs.existsSync(languagePath)) {
            client.language = require(languagePath);
            console.log(`تم تحميل اللغة: ${language}`);
        } else {
            console.log(`لم يتم العثور على ملف اللغة: ${language}، استخدام الإنجليزية كافتراضي`);
            client.language = require('../languages/en.js');
        }
    },
};
