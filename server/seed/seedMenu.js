
require("dotenv").config();
const mongoose = require("mongoose");
const Menu = require("../models/Menu");

const menuItems = [
  ["Shrimp Mushroom Risotto", "Creamy risotto with shrimp and mushrooms.", "Main Course", 499, "shrimp_mushroom_risotto.webp"],
  ["Grilled Salmon", "Grilled salmon with seasonal vegetables.", "Main Course", 649, "grilled_salmon.webp"],
  ["Filet Mignon", "Tender filet steak with house sauce.", "Main Course", 799, "filet_mignon.webp"],
  ["Burrata Salad", "Fresh burrata with tomatoes and greens.", "Starters", 349, "burrata_salad.webp"],
  ["Caesar Salad", "Lettuce, parmesan, croutons and Caesar dressing.", "Salads", 299, "caesar_salad.webp"],
  ["Crispy Calamari", "Crispy calamari with dipping sauce.", "Starters", 399, "crispy_calamari.webp"],
  ["Mushroom Bruschetta", "Toasted bread topped with mushrooms.", "Starters", 249, "mushroom_bruschetta.webp"],
  ["Caprese Salad", "Tomatoes, mozzarella and fresh basil.", "Salads", 299, "caprese_salad.webp"],
  ["Chocolate Crepe", "Crepe filled with chocolate.", "Desserts", 249, "chocolate_crepe.webp"],
  ["Berry Cheesecake", "Cheesecake topped with berry sauce.", "Desserts", 299, "berry_cheesecake.webp"],
  ["Crème Brûlée", "Vanilla custard with caramelized sugar.", "Desserts", 279, "creme_brulee.webp"],
  ["Tiramisu", "Coffee-soaked layers with mascarpone cream.", "Desserts", 299, "tiramisu.webp"],
  ["Chocolate Lava Cake", "Warm chocolate cake with molten center.", "Desserts", 329, "chocolate_lava_cake.webp"],
  ["Passion Fruit Lemonade", "Refreshing passion fruit lemonade.", "Cold Drinks", 179, "passion_fruit_lemonade.webp"],
  ["Chocolate Milkshake", "Thick chocolate milkshake.", "Cold Drinks", 199, "chocolate_milkshake.webp"],
  ["Berry Mojito", "Berry and mint refreshing cooler.", "Cold Drinks", 189, "berry_mojito.webp"],
  ["Iced Latte", "Chilled espresso with milk.", "Cold Drinks", 179, "iced_latte.webp"],
  ["Green Tea", "A soothing cup of green tea.", "Hot Drinks", 129, "green_tea.webp"],
  ["Spiced Tea", "Black tea brewed with warming spices.", "Hot Drinks", 119, "spiced_tea.webp"],
  ["Hot Chocolate", "Rich and creamy hot chocolate.", "Hot Drinks", 179, "hot_chocolate.webp"],
  ["Caramel Latte", "Espresso with steamed milk and caramel.", "Hot Drinks", 199, "caramel_latte.webp"],
  ["Cappuccino", "Espresso topped with steamed milk foam.", "Hot Drinks", 179, "cappuccino.webp"],
];

async function seedMenu() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from server/.env");
    }

    await mongoose.connect(process.env.MONGO_URI);

    for (const [name, description, category, price, imageFile] of menuItems) {
      await Menu.findOneAndUpdate(
        { name },
        {
          $set: {
            name,
            description,
            category,
            price,
            imageUrl: `/images/menu/${imageFile}`,
            isAvailable: true,
          },
        },
        { upsert: true, new: true, runValidators: true }
      );
    }

    console.log(`Successfully added or updated ${menuItems.length} menu items with images.`);
  } catch (error) {
    console.error("Menu seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedMenu();
