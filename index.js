require('dotenv').config();

const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Events
} = require('discord.js');

const { GoogleGenerativeAI } = require('@google/generative-ai');

const reports = require('./reports.json');

// =========================
// GEMINI AI SETUP
// =========================

const genAI = new GoogleGenerativeAI(
  process.env.GEMINI_API_KEY
);

const model = genAI.getGenerativeModel({
  model: 'gemini-2.5-flash'
});

// =========================
// DISCORD CLIENT
// =========================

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
        'Video ID not found in reports.json'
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

  const customId = interaction.customId;

  // Only continue if button starts with report_
  if (customId.startsWith('report_')) {

    // IMPORTANT:
    // Prevent Discord timeout
    await interaction.deferReply({
      ephemeral: true
    });

    // Extract video ID
    const videoId =
      customId.replace('report_', '');

    // Get report object
    const videoData = reports[videoId];

    // Safety check
    if (!videoData) {

      return interaction.editReply({
        content: 'No report found for this video.'
      });

    }

    // Get master report
    const masterReport =
      videoData.master_report;

    // AI Prompt
    const prompt = `
Using the report below, generate a unique 40-60 word analysis.

Choose different points each time.
Rephrase naturally.
Avoid repetitive wording.
Keep it concise and human-like.

REPORT:
${masterReport}
`;

    try {

      // Generate AI response
      const result =
        await model.generateContent(prompt);

      const response =
        result.response.text();

      // Send private AI response
      await interaction.editReply({
        content: response
      });

    } catch (error) {

      console.error(error);

      await interaction.editReply({
        content:
          'AI generation failed. Please try again later.'
      });

    }

  }

});

client.login(process.env.TOKEN);