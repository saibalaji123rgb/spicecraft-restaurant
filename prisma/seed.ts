import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

// Helper to hash password using PBKDF2 just like src/lib/auth.ts
function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return { hash, salt };
}

async function main() {
  console.log("Cleaning up database...");
  await prisma.review.deleteMany({});
  await prisma.recipe.deleteMany({});
  await prisma.ingredient.deleteMany({});
  await prisma.coupon.deleteMany({});
  await prisma.ticket.deleteMany({});
  await prisma.address.deleteMany({});
  await prisma.favorite.deleteMany({});
  await prisma.wishlistItem.deleteMany({});
  await prisma.recentlyViewed.deleteMany({});
  await prisma.orderItem.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.category.deleteMany({});

  console.log("Seeding role-based demo users...");
  const usersToSeed = [
    { name: "Super Admin", email: "admin@spicecraft.com", role: "SUPER_ADMIN", password: "admin123" },
    { name: "Restaurant Manager", email: "manager@spicecraft.com", role: "MANAGER", password: "manager123" },
    { name: "Kitchen Chef", email: "kitchen@spicecraft.com", role: "KITCHEN_STAFF", password: "kitchen123" },
    { name: "Rider Partner", email: "delivery@spicecraft.com", role: "DELIVERY_PARTNER", password: "delivery123" },
    { name: "John Doe Customer", email: "customer@spicecraft.com", role: "CUSTOMER", password: "customer123", phone: "+919876543210" },
  ];

  const userMap: Record<string, any> = {};
  for (const u of usersToSeed) {
    const { hash, salt } = hashPassword(u.password);
    const createdUser = await prisma.user.create({
      data: {
        name: u.name,
        email: u.email,
        phone: u.phone || null,
        role: u.role,
        passwordHash: hash,
        salt: salt,
        emailVerified: true,
      },
    });
    userMap[u.role] = createdUser;
    console.log(`Seeded user: ${u.email} (${u.role})`);
  }

  // Seed default address for customer
  await prisma.address.create({
    data: {
      userId: userMap["CUSTOMER"].id,
      label: "Home",
      street: "123 Delicious Lane, App. 4B",
      city: "Gourmetville",
      zipCode: "90210",
      isDefault: true,
    },
  });
  console.log("Seeded default customer address.");

  console.log("Seeding categories...");
  const categories = [
    {
      name: "Burgers",
      slug: "burgers",
      image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=80",
    },
    {
      name: "Pizzas",
      slug: "pizzas",
      image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&auto=format&fit=crop&q=80",
    },
    {
      name: "Sushi",
      slug: "sushi",
      image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=600&auto=format&fit=crop&q=80",
    },
    {
      name: "Salads",
      slug: "salads",
      image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&auto=format&fit=crop&q=80",
    },
    {
      name: "Desserts",
      slug: "desserts",
      image: "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600&auto=format&fit=crop&q=80",
    },
    {
      name: "Drinks",
      slug: "drinks",
      image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop&q=80",
    },
  ];

  const categoryMap: Record<string, any> = {};
  for (const cat of categories) {
    const created = await prisma.category.create({
      data: cat,
    });
    categoryMap[cat.slug] = created;
  }

  console.log("Seeding products...");
  const products = [
    {
      name: "Classic Beef Burger",
      description: "Flame-grilled Angus beef patty, sharp cheddar, fresh lettuce, vine tomatoes, house burger sauce, toasted brioche bun.",
      price: 299,
      image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=80",
      rating: 4.8,
      prepTime: 12,
      dietary: "",
      isAvailable: true,
      isFeatured: true,
      categoryId: categoryMap["burgers"].id,
    },
    {
      name: "Truffle Mushroom Burger",
      description: "Premium Angus beef patty, sautéed wild forest mushrooms, luxurious white truffle aioli, melted Swiss cheese, fresh wild rocket.",
      price: 399,
      image: "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=600&auto=format&fit=crop&q=80",
      rating: 4.9,
      prepTime: 15,
      dietary: "",
      isAvailable: true,
      isFeatured: true,
      categoryId: categoryMap["burgers"].id,
    },
    {
      name: "Spicy Crispy Chicken Burger",
      description: "Golden crispy buttermilk fried chicken breast, spicy jalapeño slaw, house pickled cucumbers, hot chipotle mayo.",
      price: 329,
      image: "https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?w=600&auto=format&fit=crop&q=80",
      rating: 4.6,
      prepTime: 10,
      dietary: "spicy",
      isAvailable: true,
      isFeatured: false,
      categoryId: categoryMap["burgers"].id,
    },
    {
      name: "Margherita Pizza",
      description: "Authentic San Marzano tomato sauce, fresh buffalo mozzarella, aromatic sweet basil leaves, drizzle of premium extra virgin olive oil.",
      price: 349,
      image: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&auto=format&fit=crop&q=80",
      rating: 4.7,
      prepTime: 18,
      dietary: "vegetarian",
      isAvailable: true,
      isFeatured: true,
      categoryId: categoryMap["pizzas"].id,
    },
    {
      name: "Spicy Pepperoni Pizza",
      description: "Crispy cup-and-char pepperoni, shredded mozzarella cheese, hot honey infusion, dried oregano, red pepper flakes, traditional marinara.",
      price: 449,
      image: "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600&auto=format&fit=crop&q=80",
      rating: 4.9,
      prepTime: 18,
      dietary: "spicy",
      isAvailable: true,
      isFeatured: true,
      categoryId: categoryMap["pizzas"].id,
    },
    {
      name: "Truffle Prosciutto Pizza",
      description: "Creamy white garlic sauce base, thinly sliced prosciutto di Parma, mozzarella, wild organic baby arugula, shaved Parmigiano-Reggiano, truffle oil.",
      price: 599,
      image: "https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?w=600&auto=format&fit=crop&q=80",
      rating: 4.9,
      prepTime: 20,
      dietary: "",
      isAvailable: true,
      isFeatured: false,
      categoryId: categoryMap["pizzas"].id,
    },
    {
      name: "Chef's Signature Roll Set",
      description: "An exquisite curation of 8 premium pieces of specialty rolls, including Salmon Rainbow and Dragon Rolls, served with pickled ginger and wasabi.",
      price: 699,
      image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=600&auto=format&fit=crop&q=80",
      rating: 4.9,
      prepTime: 25,
      dietary: "",
      isAvailable: true,
      isFeatured: true,
      categoryId: categoryMap["sushi"].id,
    },
    {
      name: "Spicy Tuna Roll",
      description: "Sustainably sourced yellowfin tuna, house spicy sriracha mayo, crisp English cucumber, rolled with toasted sesame seeds and chopped chives.",
      price: 399,
      image: "https://images.unsplash.com/photo-1582450871972-ab5ca641643d?w=600&auto=format&fit=crop&q=80",
      rating: 4.7,
      prepTime: 15,
      dietary: "spicy",
      isAvailable: true,
      isFeatured: false,
      categoryId: categoryMap["sushi"].id,
    },
    {
      name: "Avocado Cucumber Roll",
      description: "Creamy Hass avocado, crisp cucumbers, sushi rice, toasted sesame seeds, wrapped tightly in premium Nori seaweed paper.",
      price: 299,
      image: "https://images.unsplash.com/photo-1553621042-f6e147245754?w=600&auto=format&fit=crop&q=80",
      rating: 4.5,
      prepTime: 12,
      dietary: "vegan,vegetarian,gluten-free",
      isAvailable: true,
      isFeatured: false,
      categoryId: categoryMap["sushi"].id,
    },
    {
      name: "Mediterranean Greek Salad",
      description: "Crisp Persian cucumbers, sweet cherry tomatoes, Greek Kalamata olives, thinly sliced red onion, aged block feta cheese, wild oregano vinaigrette.",
      price: 249,
      image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80",
      rating: 4.5,
      prepTime: 8,
      dietary: "vegetarian,gluten-free",
      isAvailable: true,
      isFeatured: false,
      categoryId: categoryMap["salads"].id,
    },
    {
      name: "Warm Goat Cheese & Beetroot Salad",
      description: "Roasted red and golden beets, warm almond-crusted goat cheese medallion, candied walnuts, baby spinach, organic microgreens, honey mustard seed dressing.",
      price: 349,
      image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&auto=format&fit=crop&q=80",
      rating: 4.7,
      prepTime: 10,
      dietary: "vegetarian",
      isAvailable: true,
      isFeatured: true,
      categoryId: categoryMap["salads"].id,
    },
    {
      name: "Superfood Avocado Quinoa Bowl",
      description: "Fluffy white and red quinoa, sliced fresh avocado, steamed baby kale, seasoned black beans, sweet corn, cilantro, zesty lime-cumin vinaigrette.",
      price: 399,
      image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80",
      rating: 4.6,
      prepTime: 10,
      dietary: "vegan,vegetarian,gluten-free",
      isAvailable: true,
      isFeatured: true,
      categoryId: categoryMap["salads"].id,
    },
    {
      name: "Molten Chocolate Lava Cake",
      description: "Decadent dark chocolate sponge cake filled with a warm, rich liquid chocolate center, served with a scoop of gourmet Tahitian vanilla bean gelato.",
      price: 199,
      image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&auto=format&fit=crop&q=80",
      rating: 4.9,
      prepTime: 12,
      dietary: "vegetarian",
      isAvailable: true,
      isFeatured: true,
      categoryId: categoryMap["desserts"].id,
    },
    {
      name: "New York Classic Cheesecake",
      description: "Rich and creamy dense cream cheese cake baked on an authentic buttery graham cracker crust, topped with fresh wild strawberry compote.",
      price: 249,
      image: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=600&auto=format&fit=crop&q=80",
      rating: 4.8,
      prepTime: 5,
      dietary: "vegetarian",
      isAvailable: true,
      isFeatured: false,
      categoryId: categoryMap["desserts"].id,
    },
    {
      name: "Sparkling Strawberry Lemonade",
      description: "Cold-pressed lemon juice, fresh organic strawberry puree, sparkling mineral water, garnished with fresh mint leaves and a lemon wheel.",
      price: 129,
      image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop&q=80",
      rating: 4.7,
      prepTime: 4,
      dietary: "vegan,vegetarian,gluten-free",
      isAvailable: true,
      isFeatured: false,
      categoryId: categoryMap["drinks"].id,
    },
    {
      name: "Iced Caramel Macchiato",
      description: "Double shot of premium house-blend espresso, cold milk, rich vanilla syrup, served over ice and layered with custom buttery caramel sauce.",
      price: 149,
      image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600&auto=format&fit=crop&q=80",
      rating: 4.6,
      isAvailable: true,
      isFeatured: false,
      categoryId: categoryMap["drinks"].id,
      prepTime: 5,
      dietary: "vegetarian,gluten-free",
    },
  ];

  const productMap: Record<string, any> = {};
  for (const prod of products) {
    const created = await prisma.product.create({
      data: prod,
    });
    productMap[prod.name] = created;
  }
  console.log("Seeded all products successfully!");

  console.log("Seeding ingredients...");
  const ingredients = [
    { name: "Burger Buns", stock: 150, unit: "pcs", lowStockAlertAt: 20, supplierName: "Local Bakery", supplierContact: "bakery@local.com" },
    { name: "Beef Patty", stock: 120, unit: "pcs", lowStockAlertAt: 15, supplierName: "Quality Meats", supplierContact: "meats@quality.com" },
    { name: "Cheddar Cheese Slice", stock: 300, unit: "pcs", lowStockAlertAt: 40, supplierName: "Dairy Land", supplierContact: "cheese@dairy.com" },
    { name: "Lettuce", stock: 50, unit: "pcs", lowStockAlertAt: 10, supplierName: "Fresh Farms", supplierContact: "lettuce@farms.com" },
    { name: "Tomatoes", stock: 80, unit: "pcs", lowStockAlertAt: 15, supplierName: "Fresh Farms", supplierContact: "tomatoes@farms.com" },
    { name: "Swiss Cheese Slice", stock: 100, unit: "pcs", lowStockAlertAt: 20, supplierName: "Dairy Land", supplierContact: "cheese@dairy.com" },
    { name: "Wild Mushrooms", stock: 5000, unit: "g", lowStockAlertAt: 800, supplierName: "Fungi Farms", supplierContact: "orders@fungi.com" },
    { name: "Buttermilk Fried Chicken Breast", stock: 80, unit: "pcs", lowStockAlertAt: 15, supplierName: "Poultry Express", supplierContact: "chicken@express.com" },
    { name: "Pizza Dough", stock: 90, unit: "pcs", lowStockAlertAt: 15, supplierName: "Flour & Water", supplierContact: "dough@flour.com" },
    { name: "Mozzarella Cheese", stock: 10000, unit: "g", lowStockAlertAt: 2000, supplierName: "Dairy Land", supplierContact: "cheese@dairy.com" },
    { name: "Pepperoni Slices", stock: 4000, unit: "g", lowStockAlertAt: 1000, supplierName: "Quality Meats", supplierContact: "meats@quality.com" },
    { name: "Sushi Rice", stock: 20000, unit: "g", lowStockAlertAt: 5000, supplierName: "Rice Express", supplierContact: "rice@express.com" },
    { name: "Avocado", stock: 60, unit: "pcs", lowStockAlertAt: 10, supplierName: "Fresh Farms", supplierContact: "avocado@farms.com" },
    { name: "Quinoa", stock: 10000, unit: "g", lowStockAlertAt: 2000, supplierName: "Healthy Grains", supplierContact: "grains@healthy.com" },
    { name: "Gelato Base", stock: 15000, unit: "ml", lowStockAlertAt: 3000, supplierName: "Dairy Land", supplierContact: "base@dairy.com" },
  ];

  const ingredientMap: Record<string, any> = {};
  for (const ing of ingredients) {
    const created = await prisma.ingredient.create({
      data: ing,
    });
    ingredientMap[ing.name] = created;
  }
  console.log("Seeded all ingredients successfully!");

  console.log("Seeding recipes...");
  const recipes = [
    // Classic Beef Burger Recipe
    { productName: "Classic Beef Burger", ingredientName: "Burger Buns", quantityNeeded: 1 },
    { productName: "Classic Beef Burger", ingredientName: "Beef Patty", quantityNeeded: 1 },
    { productName: "Classic Beef Burger", ingredientName: "Cheddar Cheese Slice", quantityNeeded: 1 },
    { productName: "Classic Beef Burger", ingredientName: "Lettuce", quantityNeeded: 1 },
    { productName: "Classic Beef Burger", ingredientName: "Tomatoes", quantityNeeded: 1 },
    
    // Truffle Mushroom Burger Recipe
    { productName: "Truffle Mushroom Burger", ingredientName: "Burger Buns", quantityNeeded: 1 },
    { productName: "Truffle Mushroom Burger", ingredientName: "Beef Patty", quantityNeeded: 1 },
    { productName: "Truffle Mushroom Burger", ingredientName: "Swiss Cheese Slice", quantityNeeded: 1 },
    { productName: "Truffle Mushroom Burger", ingredientName: "Wild Mushrooms", quantityNeeded: 50 },

    // Spicy Crispy Chicken Burger Recipe
    { productName: "Spicy Crispy Chicken Burger", ingredientName: "Burger Buns", quantityNeeded: 1 },
    { productName: "Spicy Crispy Chicken Burger", ingredientName: "Buttermilk Fried Chicken Breast", quantityNeeded: 1 },
    { productName: "Spicy Crispy Chicken Burger", ingredientName: "Lettuce", quantityNeeded: 1 },

    // Margherita Pizza Recipe
    { productName: "Margherita Pizza", ingredientName: "Pizza Dough", quantityNeeded: 1 },
    { productName: "Margherita Pizza", ingredientName: "Mozzarella Cheese", quantityNeeded: 120 },
    { productName: "Margherita Pizza", ingredientName: "Tomatoes", quantityNeeded: 1 },

    // Spicy Pepperoni Pizza Recipe
    { productName: "Spicy Pepperoni Pizza", ingredientName: "Pizza Dough", quantityNeeded: 1 },
    { productName: "Spicy Pepperoni Pizza", ingredientName: "Mozzarella Cheese", quantityNeeded: 100 },
    { productName: "Spicy Pepperoni Pizza", ingredientName: "Pepperoni Slices", quantityNeeded: 60 },

    // Avocado Cucumber Roll Recipe
    { productName: "Avocado Cucumber Roll", ingredientName: "Sushi Rice", quantityNeeded: 80 },
    { productName: "Avocado Cucumber Roll", ingredientName: "Avocado", quantityNeeded: 0.5 },

    // Superfood Avocado Quinoa Bowl Recipe
    { productName: "Superfood Avocado Quinoa Bowl", ingredientName: "Quinoa", quantityNeeded: 120 },
    { productName: "Superfood Avocado Quinoa Bowl", ingredientName: "Avocado", quantityNeeded: 0.5 },
  ];

  for (const rec of recipes) {
    const prod = productMap[rec.productName];
    const ing = ingredientMap[rec.ingredientName];
    if (prod && ing) {
      await prisma.recipe.create({
        data: {
          productId: prod.id,
          ingredientId: ing.id,
          quantityNeeded: rec.quantityNeeded,
        },
      });
    }
  }
  console.log("Seeded all recipes successfully!");

  console.log("Seeding coupons...");
  const coupons = [
    { code: "SAVE10", type: "PERCENT", value: 10, minOrderValue: 200, expiresAt: new Date("2030-01-01"), isActive: true },
    { code: "WELCOME50", type: "FIXED", value: 50, minOrderValue: 150, expiresAt: new Date("2030-01-01"), isActive: true },
    { code: "SPICE20", type: "PERCENT", value: 20, minOrderValue: 500, expiresAt: new Date("2030-01-01"), isActive: true },
  ];

  for (const coup of coupons) {
    await prisma.coupon.create({
      data: coup,
    });
  }
  console.log("Seeded coupons.");

  console.log("Seeding customer reviews for products...");
  const reviews = [
    { productName: "Classic Beef Burger", rating: 5, comment: "Absolutely delicious! The patty was perfectly grilled and so juicy." },
    { productName: "Classic Beef Burger", rating: 4, comment: "Very good burger, although delivery took 5 minutes longer than expected." },
    { productName: "Truffle Mushroom Burger", rating: 5, comment: "Mindblowing taste! The white truffle aioli makes it gourmet heaven." },
    { productName: "Margherita Pizza", rating: 5, comment: "Super fresh buffalo mozzarella! Real authentic Italian taste." },
    { productName: "Spicy Pepperoni Pizza", rating: 5, comment: "Hot honey pepperoni pizza is a match made in culinary heaven. Will order again!" },
  ];

  for (const rev of reviews) {
    const actualProd = productMap[rev.productName];
    if (actualProd) {
      await prisma.review.create({
        data: {
          rating: rev.rating,
          comment: rev.comment,
          productId: actualProd.id,
          userId: userMap["CUSTOMER"].id,
          userName: userMap["CUSTOMER"].name,
        },
      });
    }
  }
  console.log("Seeded customer reviews.");

  console.log("Database seeded successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
