require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sequelize } = require('./src/models');
const models = require('./src/models');

async function createAdmin() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected');

    const adminEmail = 'admin@vphone.com';
    const adminPassword = 'Admin@12345'; // Change this to a secure password

    // Check if admin already exists
    const existing = await models.User.findOne({ where: { email: adminEmail } });
    if (existing) {
      console.log('❌ Admin already exists');
      process.exit(1);
    }

    // Hash password
    const hashed = await bcrypt.hash(adminPassword, 12);

    // Create admin user
    const admin = await models.User.create({
      email: adminEmail,
      password: hashed,
      role: 'admin',
      balance: 0,
      isActive: true
    });

    console.log('\n✅ Admin account created successfully!');
    console.log('📧 Email:', adminEmail);
    console.log('🔑 Password:', adminPassword);
    console.log('\n⚠️  Please change this password after first login!');

    process.exit(0);
  } catch (err) {
    console.error('❌ Error creating admin:', err.message);
    process.exit(1);
  }
}

createAdmin();
