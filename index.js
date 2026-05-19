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

const {
  GoogleGenerativeAI
} = require('@google/generative-ai');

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

    if (message.author.bot)
      return;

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

      const videoId =
        args[1];

      // Check video ID
      if (!videoId) {

        return message.reply(
          'Usage: !addvideo video_id + attach txt file'
        );

      }

      // Get attached txt file
      const attachment =
        message.attachments.first();

      if (!attachment) {

        return message.reply(
          'Please attach a .txt file.'
        );

      }

      try {

        // Read txt file
        const response =
          await fetch(
            attachment.url
          );

        const text =
          await response.text();

        // Split lines into points
        const points =
          text
            .split('\n')
            .map(
              line => line.trim()
            )
            .filter(
              line => line.length > 0
            );

        // Save
        reports[videoId] = {
          points: points
        };

        // Save JSON
        fs.writeFileSync(
          './reports.json',
          JSON.stringify(
            reports,
            null,
            2
          )
        );

        return message.reply(
          `Video "${videoId}" added successfully with ${points.length} points.`
        );

      } catch (error) {

        console.error(error);

        return message.reply(
          'Failed to read txt file.'
        );

      }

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

      const videoId =
        args[1];

      // Check if exists
      if (!reports[videoId]) {

        return message.reply(
          'Video ID not found.'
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

      // Extract video ID
      const videoId =
        customId.replace(
          'report_',
          ''
        );

      // Get video data
      const videoData =
        reports[videoId];

      // Safety check
      if (!videoData) {

        return interaction.editReply({
          content:
            'No report found.'
        });

      }

      const points =
        videoData.points;

      // Shuffle points
      const shuffled =
        [...points].sort(
          () => 0.5 - Math.random()
        );

      // Pick 7 points
      const selectedPoints =
        shuffled.slice(0, 7);

      // Combine points
      const combinedPoints =
        selectedPoints.join('\n');

      // =========================
      // AI PROMPT
      // =========================

      const prompt = `
Create ONE natural human-written report using these points.

Rules:
- 70-140 words
- Single paragraph only
- No bullet points
- No headings
- Natural tone
- Smooth sentence flow
- Use varied wording
- Make every response unique

POINTS:
${combinedPoints}
`;

      try {

        let result;

        try {

          result =
            await model.generateContent(
              prompt
            );

        } catch (error) {

          console.log(
            'Retrying Gemini request...'
          );

          // Wait 2 seconds
          await new Promise(
            resolve =>
              setTimeout(
                resolve,
                2000
              )
          );

          // Retry once
          result =
            await model.generateContent(
              prompt
            );

        }

        const response =
          result.response.text();

        // Send reply
        await interaction.editReply({
          content: response
        });

      } catch (error) {

        console.error(
          'FULL GEMINI ERROR:',
          error
        );

        await interaction.editReply({
          content:
            'Gemini API is temporarily busy. Please try again.'
        });

      }

    }

  }
);

client.login(process.env.TOKEN);