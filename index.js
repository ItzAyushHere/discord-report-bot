require('dotenv').config();

const fs = require('fs');

const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Events
} = require('discord.js');

const { GoogleGenerativeAI } = require('@google/generative-ai');

// =========================
// LOAD REPORTS
// =========================

let reports =
  require('./reports.json');

// =========================
// GEMINI AI
// =========================

const genAI =
  new GoogleGenerativeAI(
    process.env.GEMINI_API_KEY
  );

const model =
  genAI.getGenerativeModel({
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
  console.log(
    `Logged in as ${client.user.tag}`
  );
});

// =========================
// MESSAGE COMMANDS
// =========================

client.on(
  'messageCreate',
  async message => {

    if (message.author.bot) return;

    // =====================================
    // ADD VIDEO COMMAND
    // =====================================

    if (
      message.content.startsWith(
        '!addvideo'
      )
    ) {

      const args =
        message.content.split(' ');

      const videoId = args[1];

      const masterReport =
        args.slice(2).join(' ');

      // Validation
      if (
        !videoId ||
        !masterReport
      ) {

        return message.reply(
          'Usage: !addvideo video_id report'
        );

      }

      // Add new report
      reports[videoId] = {
        master_report:
          masterReport
      };

      // Save JSON file
      fs.writeFileSync(
        './reports.json',
        JSON.stringify(
          reports,
          null,
          2
        )
      );

      return message.reply(
        `Video "${videoId}" added successfully.`
      );

    }

    // =====================================
    // CREATE PANEL COMMAND
    // =====================================

    if (
      message.content.startsWith(
        '!createpanel'
      )
    ) {

      const args =
        message.content.split(' ');

      const videoId = args[1];

      // Check if exists
      if (!reports[videoId]) {

        return message.reply(
          'Video ID not found in reports.json'
        );

      }

      // Create button
      const button =
        new ButtonBuilder()
          .setCustomId(
            `report_${videoId}`
          )
          .setLabel(
            'Generate Report'
          )
          .setStyle(
            ButtonStyle.Primary
          );

      const row =
        new ActionRowBuilder()
          .addComponents(button);

      // Send panel
      await message.channel.send({
        content:
          `Report panel for: ${videoId}`,
        components: [row]
      });

    }

  }
);

// =========================
// BUTTON SYSTEM
// =========================

client.on(
  Events.InteractionCreate,
  async interaction => {

    if (!interaction.isButton())
      return;

    const customId =
      interaction.customId;

    // Only report buttons
    if (
      customId.startsWith(
        'report_'
      )
    ) {

      // Prevent timeout
      await interaction.deferReply({
        ephemeral: true
      });

      // Extract ID
      const videoId =
        customId.replace(
          'report_',
          ''
        );

      // Get report
      const videoData =
        reports[videoId];

      // Safety check
      if (!videoData) {

        return interaction.editReply({
          content:
            'No report found.'
        });

      }

      const masterReport =
        videoData.master_report;

      // AI Prompt
      const prompt = `
Write a natural 70-140 word report based on the provided content.

Critical Guidelines:

Avoid Obvious Errors: Do not include obvious spelling mistakes or broken grammar, as these often flag content as AI-generated. Instead, focus on natural variability in sentence structure and length.
Tone: Use casual, conversational phrasing with slight sentence fragments or contractions (like 'it's' or 'didn't') to mimic human thought processes, but keep the grammar technically correct.
Length: Strictly 70-140
Format: Single paragraph only. No headers or bullet points."
REPORT:
${masterReport}
`;

      try {

        // Generate AI response
        const result =
          await model.generateContent(
            prompt
          );

        const response =
          result.response.text();

        // Send reply
        await interaction.editReply({
          content: response
        });

      } catch (error) {

        console.error(error);

        await interaction.editReply({
          content:
            'AI generation failed.'
        });

      }

    }

  }
);

client.login(process.env.TOKEN);