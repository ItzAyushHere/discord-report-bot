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

client.on('messageCreate', async message => {

  if (message.author.bot) return;

  // Create panel command
  if (message.content === '!panel') {

    const button = new ButtonBuilder()
      .setCustomId('generate_report')
      .setLabel('Generate Report')
      .setStyle(ButtonStyle.Primary);

    const row = new ActionRowBuilder()
      .addComponents(button);

    await message.channel.send({
      content: 'Click button to generate report',
      components: [row]
    });
  }

});

client.on(Events.InteractionCreate, async interaction => {

  if (!interaction.isButton()) return;

  if (interaction.customId === 'generate_report') {

    await interaction.reply({
      content: 'Your unique report: Video discusses editing style and audience retention.',
      ephemeral: true
    });

  }

});

client.login(process.env.TOKEN);