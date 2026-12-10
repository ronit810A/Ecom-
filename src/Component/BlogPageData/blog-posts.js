const images = import.meta.glob("../../assets/blog-*.jpg", {
  eager: true,
  import: "default",
});

const articles = [
  [3, "Gaming", "Build a gaming setup that works for you", "Start with the things you feel every day. Set your monitor at a comfortable height, leave room for your mouse, and keep a lamp behind the screen to reduce glare."],
  [4, "Smart Home", "Small upgrades for a more comfortable home", "Choose one routine you want to simplify. A scheduled light or a smart plug can help you see whether automation fits your household before you buy more devices."],
  [5, "Computing", "What to check before building your first PC", "Confirm that your processor, motherboard and memory are compatible. Check case clearance for the graphics card and cooler before placing the order."],
  [1, "Technology", "How digital imaging helps clinicians compare scans", "Digital viewers let clinicians adjust contrast and review earlier images alongside newer ones. Consistent capture and clear labels make those comparisons easier."],
  [2, "Innovation", "What makes an aircraft design more efficient?", "Wing shape, weight and engine placement all affect efficiency. Designers balance those choices with how far the aircraft must fly and what it needs to carry."],
  [6, "Buying Guide", "Find out which tech upgrades are worth it", "List the tasks your current device struggles with and look for measurements that reflect those tasks. A targeted upgrade can solve the problem for less than replacing the whole device."],
  [7, "Digital Life", "Make a digital cleanup easier to maintain", "Start with downloads and screenshots, then create a simple folder structure for files you keep. Add a recurring reminder to review items that pile up quickly."],
  [8, "Technology", "How to keep older gadgets useful for longer", "Check battery health and available security updates before retiring a gadget. Devices that still receive updates can often serve as dedicated readers or media players."],
  [9, "Shopping", "What to look for when comparing online deals", "Compare the final price after delivery, check the return window, and confirm that each listing is for the same model and condition."],
  [10, "Technology", "A simple checklist for your next phone", "Think about battery life, storage and update support first. If you take a lot of photos indoors, compare sample photos taken in similar lighting."],
  [11, "Digital Life", "A backup routine you can set and check", "Schedule automatic backups for your important files. Try restoring a small folder so you know where to find your files if something goes wrong."],
  [12, "Buying Guide", "How to choose a charger for several devices", "Check the charging standards your devices support and how the charger splits power when several ports are in use. Match your cables to the power you need."],
  [13, "Computing", "Pick a display for the way you work", "Check how much desk space you have and what resolution your laptop supports. A height-adjustable stand and clear text can matter more than a higher refresh rate for office work."],
  [14, "Audio", "What to try before buying headphones", "Listen with a familiar track, test the microphone, and wear the headphones long enough to notice pressure. Consider whether you need to hear what is happening around you."],
  [15, "Gaming", "Give game downloads their own space", "Check whether your console or PC supports an additional drive. Compare supported storage types and keep enough free space for updates as well as new games."],
  [16, "Smart Home", "Start with a better home Wi-Fi layout", "Place your router in an open, central spot and test the rooms where you actually use Wi-Fi. A placement change can improve coverage before you consider buying extra hardware."],
  [17, "Buying Guide", "What to ask before buying refurbished tech", "Ask how the seller grades its devices, which accessories are included, and whether there is a warranty. Check the return policy before committing."],
  [9, "Workspaces", "A desk setup that adapts to your day", "Keep the tools you use most within easy reach, and leave a clear area for writing or planning."],
  [8, "Smart Home", "Plan your lighting room by room", "Use task lighting near desks and counters, and consider dimmable lamps in rooms where you relax."],
  [7, "Digital Life", "Set up a shared device for your household", "Use separate profiles to keep saved settings, notifications and personal files organized."],
  [6, "Buying Guide", "What to pack in a compact travel tech kit", "Bring the cables your devices actually use, and check which adapters you will need at your destination."],
  [5, "Computing", "Make your desktop easier to maintain", "Label cables, keep ports accessible, and leave space around vents so that cleaning is straightforward."],
  [4, "Smart Home", "Choose a speaker for a small room", "Check placement options and listen at the volume you typically use before deciding how much power you need."],
  [3, "Gaming", "Organize a shared gaming space", "Give controllers a charging spot and keep cables out of walkways so everyone can get started easily."],
  [6, "Buying Guide", "Compare keyboard layouts before ordering", "Check where the navigation keys sit and whether you use a separate number pad. A familiar layout can make switching between devices easier."],
  [7, "Computing", "Pick the right USB-C hub for your laptop", "Make a list of the ports you need. Check that your laptop supports video and charging over USB-C before choosing a hub that advertises those features."],
  [10, "Computing", "Choose an external drive for your files", "Estimate how much space your files need today and how quickly that will grow. A portable SSD can make frequent transfers easier when you work away from your desk."],
  [11, "Smart Home", "Set up a timer for everyday appliances", "Check the timer's power rating against the appliance and start with a simple schedule you can easily adjust."],
  [12, "Audio", "Make speech clearer on video calls", "Move the microphone closer, choose a quieter room, and record a short sample to check how your voice sounds."],
  [13, "Gaming", "Find a controller that fits your hands", "Check whether you can comfortably reach the triggers and sticks. Confirm compatibility with the games and devices you use."],
  [14, "Workspaces", "Tidy the cables behind your desk", "Group cables by where they connect, leave enough slack to move your devices, and use reusable ties so replacements stay simple."],
  [15, "Buying Guide", "Check what comes with an open-box device", "Confirm that the charger and other essentials are included. Ask the seller how the device was inspected and how returns work."],
];

const firstPostDate = Date.UTC(2026, 10, 27);
const millisecondsPerDay = 86_400_000;

export const blogPosts = articles.map(([imageNumber, category, title, excerpt], index) => ({
  id: index + 1,
  category,
  title,
  excerpt,
  image: images[`../../assets/blog-${imageNumber}.jpg`],
  date: new Date(firstPostDate - index * millisecondsPerDay).toISOString().slice(0, 10),
}));
