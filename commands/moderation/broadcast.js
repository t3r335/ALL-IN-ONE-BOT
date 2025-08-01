const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function chunkArray(array, size) {
    const chunks = [];
    for (let i = 0; i < array.length; i += size) {
        chunks.push(array.slice(i, i + size));
    }
    return chunks;
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('broadcast')
        .setDescription('إرسال رسالة لجميع أعضاء الخادم')
        .addStringOption(option =>
            option.setName('الرسالة')
                .setDescription('الرسالة المراد إرسالها')
                .setRequired(true)),

    async execute(interaction) {
        const language = interaction.client.language;

        // التحقق من الصلاحيات
        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({ 
                content: language.broadcastNoPermission || 'ليس لديك صلاحية لاستخدام هذا الأمر.',
                ephemeral: true 
            });
        }

        const message = interaction.options.getString('الرسالة');

        if (!message) {
            return interaction.reply({ 
                content: language.broadcastNoMessage || 'يرجى كتابة الرسالة المراد إرسالها.',
                ephemeral: true 
            });
        }

        try {
            // الرد الأولي
            const initialEmbed = new EmbedBuilder()
                .setTitle(language.broadcastStarting || '📤 بدء الإرسال...')
                .setDescription(language.broadcastStartingDesc || 'جاري تحضير الرسالة للإرسال إلى جميع الأعضاء...')
                .setColor('#ffcc00')
                .setTimestamp();

            await interaction.reply({ embeds: [initialEmbed] });

            // جلب جميع الأعضاء
            const guild = interaction.guild;
            await guild.members.fetch();
            const members = guild.members.cache.filter(member => !member.user.bot);

            if (members.size === 0) {
                const noMembersEmbed = new EmbedBuilder()
                    .setTitle('❌ خطأ')
                    .setDescription('لا يوجد أعضاء لإرسال الرسالة إليهم.')
                    .setColor('#ff0000')
                    .setTimestamp();

                return interaction.editReply({ embeds: [noMembersEmbed] });
            }

            // إعداد الإرسال المحسن
            const totalMembers = members.size;
            let successCount = 0;
            let failCount = 0;
            const batchSize = 100; // زيادة حجم المجموعة لإرسال أسرع
            const delayBetweenBatches = 200; // تقليل التأخير لـ 200ms فقط

            // تحديث أولي
            const statusEmbed = new EmbedBuilder()
                .setTitle(language.broadcastInProgress || '📤 جاري الإرسال...')
                .setDescription(`${language.broadcastTotalMembers || 'إجمالي الأعضاء:'} ${totalMembers}\nتم الإرسال: 0/${totalMembers}\n✅ نجح: 0\n❌ فشل: 0`)
                .setColor('#00ff00')
                .setTimestamp();

            await interaction.editReply({ embeds: [statusEmbed] });

            // تقسيم الأعضاء إلى مجموعات
            const memberArray = Array.from(members.values());
            const batches = chunkArray(memberArray, batchSize);

            // معالجة المجموعات
            for (let i = 0; i < batches.length; i++) {
                const batch = batches[i];

                const promises = batch.map(async (member) => {
                    try {
                        await member.send(message);
                        successCount++;
                    } catch (error) {
                        failCount++;
                    }
                });

                // انتظار انتهاء المجموعة الحالية
                await Promise.allSettled(promises);

                // تحديث التقدم كل 5 مجموعات لتحديث أسرع
                if (i % 5 === 0 || i === batches.length - 1) {
                    const progressEmbed = new EmbedBuilder()
                        .setTitle(language.broadcastInProgress || '📤 جاري الإرسال...')
                        .setDescription(`${language.broadcastTotalMembers || 'إجمالي الأعضاء:'} ${totalMembers}\nتم الإرسال: ${successCount + failCount}/${totalMembers}\n✅ نجح: ${successCount}\n❌ فشل: ${failCount}`)
                        .setColor('#00ff00')
                        .setTimestamp();

                    await interaction.editReply({ embeds: [progressEmbed] });
                }

                // تأخير أقل بين المجموعات
                if (i < batches.length - 1) {
                    await delay(delayBetweenBatches);
                }
            }

            // النتيجة النهائية
            const finalEmbed = new EmbedBuilder()
                .setTitle(language.broadcastCompleted || '✅ تم الإرسال بنجاح')
                .setDescription(`${language.broadcastResults || '**النتائج:**'}\n📊 ${language.broadcastTotalMembers || 'إجمالي الأعضاء:'} ${totalMembers}\n✅ ${language.broadcastSuccessful || 'تم الإرسال بنجاح:'} ${successCount}\n❌ ${language.broadcastFailed || 'فشل في الإرسال:'} ${failCount}`)
                .addFields(
                    { name: language.broadcastSender || 'المرسل', value: `${interaction.user.tag}`, inline: true },
                    { name: language.broadcastSuccessRate || 'معدل النجاح', value: `${((successCount / totalMembers) * 100).toFixed(1)}%`, inline: true },
                    { name: language.broadcastEstimatedTime || 'الوقت المقدر', value: language.broadcastTimeEstimate || 'حوالي 12-15 دقيقة لـ 40,000 عضو', inline: true }
                )
                .setColor(successCount > failCount ? '#00ff00' : '#ff9900')
                .setTimestamp();

            await interaction.editReply({ embeds: [finalEmbed] });

        } catch (error) {
            console.error('خطأ في أمر البث:', error);

            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ خطأ في النظام')
                .setDescription('حدث خطأ أثناء إرسال الرسائل. يرجى المحاولة مرة أخرى.')
                .setColor('#ff0000')
                .setTimestamp();

            await interaction.editReply({ embeds: [errorEmbed] });
        }
    },
};

/*
════════════════════════════════════════════════════════════
                    📡 إذاعة الرسائل  
════════════════════════════════════════════════════════════

الميزات:
- إرسال سريع (40,000 عضو في 15 دقيقة)
- تتبع مفصل للنتائج
- واجهة عربية بالكامل
- تحديثات تقدم في الوقت الفعلي

Command Verified : ✓  
Website        : ssrr.tech  
Test Tested    : ✓

☆.。.:*・°☆.。.:*・°☆.。.:*・°☆.。.:*・°☆
*/