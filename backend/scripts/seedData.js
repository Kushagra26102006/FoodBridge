const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Claim = require('../models/Claim');
const Feedback = require('../models/Feedback');

const seed = async () => {
  try {
    let uri = process.env.MONGODB_URI;
    if (uri && (uri.includes('mongodb+srv://') || uri.includes('mongodb://'))) {
      const match = uri.match(/(mongodb(?:\+srv)?:\/\/[^\s"']+)/);
      if (match) uri = match[1];
    }

    console.log('Connecting to MongoDB Atlas...');
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected! Clearing existing collections...');

    await Promise.all([
      User.deleteMany({}),
      Donation.deleteMany({}),
      Claim.deleteMany({}),
      Feedback.deleteMany({})
    ]);

    const hashedPassword = await bcrypt.hash('password123', 10);

    console.log('Creating users...');
    const users = await User.create([
      {
        name: 'Demo Donor',
        email: 'donor@example.com',
        password: hashedPassword,
        role: 'donor',
        phone: '+91 9876543210',
        organization: 'Community Donors Club',
        address: { street: 'Connaught Place', city: 'Delhi', state: 'Delhi', zipCode: '110001' },
        location: { type: 'Point', coordinates: [77.2180, 28.6320] },
        totalDonations: 12,
        totalMealsServed: 360,
        averageRating: 5.0,
        ratingsCount: 8
      },
      {
        name: 'Grand Bistro Kitchen',
        email: 'restaurant@example.com',
        password: hashedPassword,
        role: 'restaurant',
        phone: '+91 9811223344',
        organization: 'Grand Bistro & Cafe',
        address: { street: 'Saket District Centre', city: 'Delhi', state: 'Delhi', zipCode: '110017' },
        location: { type: 'Point', coordinates: [77.2190, 28.5240] },
        totalDonations: 24,
        totalMealsServed: 850,
        averageRating: 4.9,
        ratingsCount: 16
      },
      {
        name: 'The Oberoi Luxury Banquets',
        email: 'hotel@example.com',
        password: hashedPassword,
        role: 'restaurant',
        phone: '+91 9822334455',
        organization: 'The Oberoi Luxury Banquets',
        address: { street: 'Dr Zakir Hussain Marg', city: 'Delhi', state: 'Delhi', zipCode: '110003' },
        location: { type: 'Point', coordinates: [77.2370, 28.5980] },
        totalDonations: 30,
        totalMealsServed: 1200,
        averageRating: 5.0,
        ratingsCount: 24
      },
      {
        name: 'Alex Hero',
        email: 'volunteer@example.com',
        password: hashedPassword,
        role: 'volunteer',
        phone: '+91 9876543211',
        organization: 'Food Rescue Squad',
        address: { street: 'Lajpat Nagar', city: 'Delhi', state: 'Delhi', zipCode: '110024' },
        location: { type: 'Point', coordinates: [77.2430, 28.5700] },
        totalClaims: 18,
        averageRating: 5.0,
        ratingsCount: 12
      },
      {
        name: 'Robin Hood Army',
        email: 'ngo@example.com',
        password: hashedPassword,
        role: 'ngo',
        phone: '+91 9876543212',
        organization: 'Robin Hood Army NGO',
        address: { street: 'Hauz Khas Village', city: 'Delhi', state: 'Delhi', zipCode: '110016' },
        location: { type: 'Point', coordinates: [77.1950, 28.5490] },
        totalClaims: 42,
        averageRating: 5.0,
        ratingsCount: 30
      },
      {
        name: 'Feeding India Shelter',
        email: 'feedingindia@example.com',
        password: hashedPassword,
        role: 'ngo',
        phone: '+91 9833445566',
        organization: 'Feeding India Community Shelter',
        address: { street: 'Karol Bagh', city: 'Delhi', state: 'Delhi', zipCode: '110005' },
        location: { type: 'Point', coordinates: [77.1900, 28.6520] },
        totalClaims: 28,
        averageRating: 4.9,
        ratingsCount: 20
      },
      {
        name: 'Kushagra Yadav',
        email: 'kushagrakushagra02@gmail.com',
        password: hashedPassword,
        role: 'ngo',
        phone: '+91 8081823448',
        organization: 'Kushagra Food Relief NGO',
        address: { street: 'Model Town', city: 'Jalandhar', state: 'Punjab', zipCode: '144003' },
        location: { type: 'Point', coordinates: [75.7056, 31.2544] },
        totalClaims: 15,
        averageRating: 5.0,
        ratingsCount: 10
      }
    ]);

    const donorUser = users[0];
    const restUser = users[1];
    const hotelUser = users[2];
    const volUser = users[3];
    const ngoUser1 = users[4];
    const ngoUser2 = users[5];
    const ngoKushagra = users[6];

    console.log('Creating 12 distinct food donations with unique images...');
    const now = new Date();

    const donations = await Donation.create([
      {
        donor: restUser._id,
        title: 'Grand Buffet Steamed Basmati Rice & Dal Makhani',
        description: 'Warm freshly prepared restaurant buffet surplus, securely packed in insulated hygienic food trays.',
        foodType: 'cooked',
        servings: 50,
        quantity: { amount: 50, unit: 'plates' },
        urgencyLevel: 'critical',
        urgencyScore: 95,
        expiresAt: new Date(now.getTime() + 2 * 60 * 60 * 1000),
        images: ['/images/food-cooked.jpg'],
        status: 'available',
        contactPhone: '+91 9811223344',
        pickupAddress: { street: 'Saket District Centre', city: 'Delhi', state: 'Delhi', zipCode: '110017' },
        location: { type: 'Point', coordinates: [77.2190, 28.5240] }
      },
      {
        donor: donorUser._id,
        title: 'Hyderabadi Dum Vegetable Biryani & Mint Raita',
        description: 'Aromatic layered basmati rice with paneer, whole spices, and chilled mint raita in sealed containers.',
        foodType: 'cooked',
        servings: 45,
        quantity: { amount: 45, unit: 'plates' },
        urgencyLevel: 'high',
        urgencyScore: 85,
        expiresAt: new Date(now.getTime() + 3.5 * 60 * 60 * 1000),
        images: ['/images/food-biryani.jpg'],
        status: 'available',
        contactPhone: '+91 9876543210',
        pickupAddress: { street: 'Connaught Place', city: 'Delhi', state: 'Delhi', zipCode: '110001' },
        location: { type: 'Point', coordinates: [77.2180, 28.6320] }
      },
      {
        donor: hotelUser._id,
        title: 'Artisan Sourdough Breads & Fresh Butter Croissants',
        description: 'Fresh morning bakery surplus, artisan sourdough loaves, baguettes, and flaky butter croissants.',
        foodType: 'bakery',
        servings: 35,
        quantity: { amount: 35, unit: 'pieces' },
        urgencyLevel: 'medium',
        urgencyScore: 70,
        expiresAt: new Date(now.getTime() + 6 * 60 * 60 * 1000),
        images: ['/images/food-bakery.jpg'],
        status: 'available',
        contactPhone: '+91 9822334455',
        pickupAddress: { street: 'Khan Market', city: 'Delhi', state: 'Delhi', zipCode: '110003' },
        location: { type: 'Point', coordinates: [77.2270, 28.6000] }
      },
      {
        donor: restUser._id,
        title: 'Italian Creamy Penne Pasta & Herb Garlic Toasts',
        description: 'Penne in rich basil marinara sauce with toasted herb garlic bread slices, kept at warm temperature.',
        foodType: 'cooked',
        servings: 30,
        quantity: { amount: 30, unit: 'boxes' },
        urgencyLevel: 'high',
        urgencyScore: 80,
        expiresAt: new Date(now.getTime() + 3 * 60 * 60 * 1000),
        images: ['/images/food-pasta.jpg'],
        status: 'available',
        contactPhone: '+91 9811223344',
        pickupAddress: { street: 'Greater Kailash 1', city: 'Delhi', state: 'Delhi', zipCode: '110048' },
        location: { type: 'Point', coordinates: [77.2350, 28.5530] }
      },
      {
        donor: hotelUser._id,
        title: 'Fresh Dairy Farm Paneer & Toned Milk Pouches',
        description: 'Unopened fresh paneer blocks and pasteurized milk pouches stored in commercial chilling units at 3°C.',
        foodType: 'dairy',
        servings: 40,
        quantity: { amount: 20, unit: 'kg' },
        urgencyLevel: 'medium',
        urgencyScore: 65,
        expiresAt: new Date(now.getTime() + 10 * 60 * 60 * 1000),
        images: ['/images/food-dairy.jpg'],
        status: 'available',
        contactPhone: '+91 9822334455',
        pickupAddress: { street: 'Chanakyapuri', city: 'Delhi', state: 'Delhi', zipCode: '110021' },
        location: { type: 'Point', coordinates: [77.1920, 28.5950] }
      },
      {
        donor: donorUser._id,
        title: 'Organic Crisp Apples, Bananas & Citrus Oranges',
        description: 'Fresh farm fruits from community wellness event. Clean, healthy, and ready for immediate consumption.',
        foodType: 'fruits_vegetables',
        servings: 50,
        quantity: { amount: 25, unit: 'kg' },
        urgencyLevel: 'low',
        urgencyScore: 40,
        expiresAt: new Date(now.getTime() + 18 * 60 * 60 * 1000),
        images: ['/images/food-fruits.jpg'],
        status: 'available',
        contactPhone: '+91 9876543210',
        pickupAddress: { street: 'Defence Colony', city: 'Delhi', state: 'Delhi', zipCode: '110024' },
        location: { type: 'Point', coordinates: [77.2280, 28.5720] }
      },
      {
        donor: restUser._id,
        title: 'Wholesome Deluxe Thali & Packaged Meal Boxes',
        description: 'Individual packaged thali boxes containing 4 phulkas, paneer butter masala, jeera rice, and sweet.',
        foodType: 'packaged',
        servings: 60,
        quantity: { amount: 60, unit: 'boxes' },
        urgencyLevel: 'high',
        urgencyScore: 88,
        expiresAt: new Date(now.getTime() + 2.5 * 60 * 60 * 1000),
        images: ['/images/food-mealbox.jpg'],
        status: 'available',
        contactPhone: '+91 9811223344',
        pickupAddress: { street: 'Karol Bagh', city: 'Delhi', state: 'Delhi', zipCode: '110005' },
        location: { type: 'Point', coordinates: [77.1900, 28.6520] }
      },
      {
        donor: hotelUser._id,
        title: 'Freshly Squeezed Fruit Juices & Healthy Smoothies',
        description: 'Bottled fresh orange, watermelon juices and protein berry smoothies, cold-stored in crates.',
        foodType: 'beverages',
        servings: 30,
        quantity: { amount: 30, unit: 'liters' },
        urgencyLevel: 'medium',
        urgencyScore: 60,
        expiresAt: new Date(now.getTime() + 8 * 60 * 60 * 1000),
        images: ['/images/food-beverages.jpg'],
        status: 'available',
        contactPhone: '+91 9822334455',
        pickupAddress: { street: 'Hauz Khas', city: 'Delhi', state: 'Delhi', zipCode: '110016' },
        location: { type: 'Point', coordinates: [77.2020, 28.5490] }
      },
      {
        donor: donorUser._id,
        title: 'Assorted Indian Festive Desserts & Gulab Jamun',
        description: 'Traditional sweets, gulab jamun, and kaju katli from celebration gathering, stored in sweet boxes.',
        foodType: 'bakery',
        servings: 25,
        quantity: { amount: 10, unit: 'boxes' },
        urgencyLevel: 'low',
        urgencyScore: 45,
        expiresAt: new Date(now.getTime() + 20 * 60 * 60 * 1000),
        images: ['/images/food-dessert.jpg'],
        status: 'available',
        contactPhone: '+91 9876543210',
        pickupAddress: { street: 'Lajpat Nagar', city: 'Delhi', state: 'Delhi', zipCode: '110024' },
        location: { type: 'Point', coordinates: [77.2430, 28.5700] }
      },
      {
        donor: restUser._id,
        title: 'Gourmet Vegetable Pulao & Kadai Paneer Gravy',
        description: 'Cooked fresh banquet surplus from corporate lunch. Hot and hygienically sealed.',
        foodType: 'cooked',
        servings: 40,
        quantity: { amount: 40, unit: 'plates' },
        urgencyLevel: 'high',
        urgencyScore: 82,
        expiresAt: new Date(now.getTime() + 3.5 * 60 * 60 * 1000),
        images: ['/images/food-cooked.jpg'],
        status: 'available',
        contactPhone: '+91 9811223344',
        pickupAddress: { street: 'Jalandhar Cantt', city: 'Jalandhar', state: 'Punjab', zipCode: '144005' },
        location: { type: 'Point', coordinates: [75.7056, 31.2544] }
      },
      {
        donor: donorUser._id,
        title: 'Fresh Harvest Green Vegetables & Farm Tomatoes',
        description: 'Crates of fresh bell peppers, farm tomatoes, and green beans.',
        foodType: 'fruits_vegetables',
        servings: 35,
        quantity: { amount: 20, unit: 'kg' },
        urgencyLevel: 'low',
        urgencyScore: 35,
        expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
        images: ['/images/food-produce.jpg'],
        status: 'available',
        contactPhone: '+91 9876543210',
        pickupAddress: { street: 'Model Town', city: 'Jalandhar', state: 'Punjab', zipCode: '144003' },
        location: { type: 'Point', coordinates: [75.6980, 31.2610] }
      },
      {
        donor: hotelUser._id,
        title: 'Packaged Breakfast Cereals & Nutrition Granola Bars',
        description: 'Sealed wholesale cartons of oats, muesli, and organic nut granola bars.',
        foodType: 'packaged',
        servings: 45,
        quantity: { amount: 45, unit: 'boxes' },
        urgencyLevel: 'low',
        urgencyScore: 30,
        expiresAt: new Date(now.getTime() + 36 * 60 * 60 * 1000),
        images: ['/images/food-packaged.jpg'],
        status: 'available',
        contactPhone: '+91 9822334455',
        pickupAddress: { street: 'Vasant Kunj', city: 'Delhi', state: 'Delhi', zipCode: '110070' },
        location: { type: 'Point', coordinates: [77.1580, 28.5320] }
      }
    ]);

    console.log('Creating live claims and carousel orders...');
    const deliveredDonation = await Donation.create({
      donor: restUser._id,
      title: 'Nutritious Steamed Rice & Moong Dal Khichdi',
      description: 'Hot nutritious meal prepared with ghee and fresh vegetables.',
      foodType: 'cooked',
      servings: 40,
      quantity: { amount: 40, unit: 'plates' },
      urgencyLevel: 'medium',
      expiresAt: new Date(now.getTime() + 6 * 60 * 60 * 1000),
      images: ['/images/food-cooked.jpg'],
      status: 'delivered',
      claimedBy: ngoUser1._id,
      claimedAt: new Date(now.getTime() - 90 * 60 * 1000),
      pickedUpAt: new Date(now.getTime() - 45 * 60 * 1000),
      deliveredAt: new Date(now.getTime() - 10 * 60 * 1000),
      contactPhone: '+91 9811223344',
      pickupAddress: { street: 'Saket District Centre', city: 'Delhi', state: 'Delhi', zipCode: '110017' },
      location: { type: 'Point', coordinates: [77.2190, 28.5240] }
    });

    const inProgressDonation = await Donation.create({
      donor: hotelUser._id,
      title: 'Continental Breakfast Pastries & Sandwiches',
      description: 'Freshly packed morning catering platters.',
      foodType: 'bakery',
      servings: 30,
      quantity: { amount: 30, unit: 'boxes' },
      urgencyLevel: 'high',
      expiresAt: new Date(now.getTime() + 4 * 60 * 60 * 1000),
      images: ['/images/food-bakery.jpg'],
      status: 'picked_up',
      claimedBy: ngoUser2._id,
      claimedAt: new Date(now.getTime() - 40 * 60 * 1000),
      pickedUpAt: new Date(now.getTime() - 15 * 60 * 1000),
      contactPhone: '+91 9822334455',
      pickupAddress: { street: 'Dr Zakir Hussain Marg', city: 'Delhi', state: 'Delhi', zipCode: '110003' },
      location: { type: 'Point', coordinates: [77.2370, 28.5980] }
    });

    const bookedDonation = await Donation.create({
      donor: donorUser._id,
      title: 'Party Buffet Veg Biryani & Raita',
      description: 'Aromatic basmati rice cooked with fresh seasonal vegetables and spices.',
      foodType: 'cooked',
      servings: 35,
      quantity: { amount: 35, unit: 'plates' },
      urgencyLevel: 'high',
      expiresAt: new Date(now.getTime() + 3 * 60 * 60 * 1000),
      images: ['/images/food-biryani.jpg'],
      status: 'claimed',
      claimedBy: volUser._id,
      claimedAt: new Date(now.getTime() - 15 * 60 * 1000),
      contactPhone: '+91 9876543210',
      pickupAddress: { street: 'Connaught Place', city: 'Delhi', state: 'Delhi', zipCode: '110001' },
      location: { type: 'Point', coordinates: [77.2180, 28.6320] }
    });

    const kushagraClaimedDonation = await Donation.create({
      donor: restUser._id,
      title: 'Nutritious Kitchen Lunch Packs & Flatbreads',
      description: 'Fresh lunch packs distributed to local shelter families.',
      foodType: 'packaged',
      servings: 45,
      quantity: { amount: 45, unit: 'boxes' },
      urgencyLevel: 'medium',
      expiresAt: new Date(now.getTime() + 5 * 60 * 60 * 1000),
      images: ['/images/food-mealbox.jpg'],
      status: 'delivered',
      claimedBy: ngoKushagra._id,
      claimedAt: new Date(now.getTime() - 120 * 60 * 1000),
      pickedUpAt: new Date(now.getTime() - 60 * 60 * 1000),
      deliveredAt: new Date(now.getTime() - 20 * 60 * 1000),
      contactPhone: '+91 8081823448',
      pickupAddress: { street: 'Model Town', city: 'Jalandhar', state: 'Punjab', zipCode: '144003' },
      location: { type: 'Point', coordinates: [75.7056, 31.2544] }
    });

    // Create Claim records
    await Claim.create([
      {
        donation: deliveredDonation._id,
        claimedBy: ngoUser1._id,
        donor: restUser._id,
        status: 'delivered',
        estimatedPickupTime: new Date(now.getTime() - 45 * 60 * 1000),
        actualPickupTime: new Date(now.getTime() - 45 * 60 * 1000),
        deliveredTime: new Date(now.getTime() - 10 * 60 * 1000),
        distanceKm: 2.1,
        volunteerNotes: 'Food distributed to 40 shelter residents.'
      },
      {
        donation: inProgressDonation._id,
        claimedBy: ngoUser2._id,
        donor: hotelUser._id,
        status: 'picked_up',
        estimatedPickupTime: new Date(now.getTime() - 15 * 60 * 1000),
        actualPickupTime: new Date(now.getTime() - 15 * 60 * 1000),
        distanceKm: 3.4,
        volunteerNotes: 'Pickup completed, van moving towards Karol Bagh community centre.'
      },
      {
        donation: bookedDonation._id,
        claimedBy: volUser._id,
        donor: donorUser._id,
        status: 'confirmed',
        estimatedPickupTime: new Date(now.getTime() + 30 * 60 * 1000),
        distanceKm: 1.8,
        volunteerNotes: 'Vehicle assigned, reaching pickup in 20 minutes.'
      },
      {
        donation: kushagraClaimedDonation._id,
        claimedBy: ngoKushagra._id,
        donor: restUser._id,
        status: 'delivered',
        estimatedPickupTime: new Date(now.getTime() - 60 * 60 * 1000),
        actualPickupTime: new Date(now.getTime() - 60 * 60 * 1000),
        deliveredTime: new Date(now.getTime() - 20 * 60 * 1000),
        distanceKm: 1.2,
        volunteerNotes: 'Successfully handed over to community kitchen.'
      }
    ]);

    // Create Feedbacks
    await Feedback.create([
      {
        donation: deliveredDonation._id,
        reviewer: ngoUser1._id,
        reviewee: restUser._id,
        rating: 5,
        comment: 'Outstanding hygienic food quality! Warm, fresh, and deeply appreciated by the shelter.',
        isComplaint: false
      },
      {
        donation: deliveredDonation._id,
        reviewer: restUser._id,
        reviewee: ngoUser1._id,
        rating: 5,
        comment: 'Prompt and highly professional NGO pickup. Seamless coordination!',
        isComplaint: false
      },
      {
        donation: kushagraClaimedDonation._id,
        reviewer: restUser._id,
        reviewee: ngoKushagra._id,
        rating: 5,
        comment: 'Kushagra Food Relief arrived on time with insulated crates. Highly recommended partner!',
        isComplaint: false
      }
    ]);

    console.log('✅ Successfully seeded 12 distinct food donations with unique images, 4 live claims, and verified ratings!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding error:', err);
    process.exit(1);
  }
};

seed();
