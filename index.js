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

// REPORT POOLS

const video1Reports = [
  'Video 1 focuses heavily on pacing and viewer retention.',
  'The creator uses strong intro hooks in Video 1.',
  'Video 1 editing style improves audience engagement.'
];

const video2Reports = [
  'Video 2 mainly discusses storytelling techniques.',
  'The creator uses smooth transitions in Video 2.',
  'Video 2 maintains audience attention using quick edits.'
];

const video3Reports = [
  'Video 3 focuses on visual presentation.',
  'The creator uses sound effects effectively in Video 3.',
  'Video 3 has strong audience engagement strategies.'
];

// PANEL COMMAND

client.on('messageCreate', async message => {

  if (message.author.bot) return;

  if (message.content === '!panel') {

    const row = new ActionRowBuilder()
      .addComponents(

        new ButtonBuilder()
          .setCustomId('video1')
          .setLabel('Video 1')
          .setStyle(ButtonStyle.Primary),

        new ButtonBuilder()
          .setCustomId('video2')
          .setLabel('Video 2')
          .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
          .setCustomId('video3')
          .setLabel('Video 3')
          .setStyle(ButtonStyle.Danger)

      );

    await message.channel.send({
      content: 'Select a video report:',
      components: [row]
    });
  }

});

// BUTTON INTERACTIONS

client.on(Events.InteractionCreate, async interaction => {

  if (!interaction.isButton()) return;

  let reports = [];

  if (interaction.customId === 'video1') {
    reports = video1Reports;
  }

  if (interaction.customId === 'video2') {
    reports = video2Reports;
  }

  if (interaction.customId === 'video3') {
    reports = video3Reports;
  }

  const randomReport =
    reports[Math.floor(Math.random() * reports.length)];

  await interaction.reply({
    content: randomReport,
    ephemeral: true
  });

});

client.login(process.env.TOKEN);