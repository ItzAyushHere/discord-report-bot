require('dotenv').config();

const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Events
} = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

client.once('ready', () => {
  console.log(`Logged in as ${client.user.tag}`);
});

// =========================
// REPORT DATABASE
// =========================

const reports = require('./reports.json');
// =========================
// CREATE PANEL COMMAND
// =========================

client.on('messageCreate', async message => {

  if (message.author.bot) return;

  // Example:
  // !createpanel mrbeast_latest

  if (message.content.startsWith('!createpanel')) {

    const args = message.content.split(' ');
    const videoId = args[1];

    // Check if video exists
    if (!reports[videoId]) {

      return message.reply(
        'Video ID not found inside reports database.'
      );

    }

    // Create button
    const button = new ButtonBuilder()
      .setCustomId(`report_${videoId}`)
      .setLabel('Generate Report')
      .setStyle(ButtonStyle.Primary);

    const row = new ActionRowBuilder()
      .addComponents(button);

    // Send panel
    await message.channel.send({
      content: `Report panel for: ${videoId}`,
      components: [row]
    });

  }

});

// =========================
// BUTTON SYSTEM
// =========================

client.on(Events.InteractionCreate, async interaction => {

  if (!interaction.isButton()) return;

  // Get button ID
  const customId = interaction.customId;

  // Check if button starts with "report_"
  if (customId.startsWith('report_')) {

    // Extract video ID
    const videoId =
      customId.replace('report_', '');

    // Get report pool
    const videoReports = reports[videoId];

    // Safety check
    if (!videoReports) {

      return interaction.reply({
        content: 'No reports found for this video.',
        ephemeral: true
      });

    }

    // Pick random report
    const randomReport =
      videoReports[
        Math.floor(Math.random() * videoReports.length)
      ];

    // Send private reply
    await interaction.reply({
      content: randomReport,
      ephemeral: true
    });

  }

});

client.login(process.env.TOKEN);