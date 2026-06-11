import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  try {
    console.log('Starting database seed...')
    
    // Clean existing data (optional - removes old test data)
    console.log('Cleaning existing data...')
    await prisma.auditLog.deleteMany()
    await prisma.review.deleteMany()
    await prisma.booking.deleteMany()
    await prisma.service.deleteMany()
    await prisma.admin.deleteMany()
    await prisma.artisan.deleteMany()
    await prisma.customer.deleteMany()
    await prisma.user.deleteMany()
    console.log('✅ Cleanup completed')
    
    // ==================== CREATE ADMIN ====================
    const adminPassword = await bcrypt.hash('Admin123!', 10)
    
    const adminUser = await prisma.user.create({
      data: {
        email: 'admin@atisan.com',
        password: adminPassword,
        phoneNumber: '+2348012345678',
        role: 'ADMIN',
        isActive: true,
        isVerified: true,
        admin: {
          create: {
            permissions: [
              'MANAGE_USERS',
              'MANAGE_SERVICES',
              'MANAGE_BOOKINGS',
              'VIEW_ANALYTICS',
              'MANAGE_ARTISANS',
              'MANAGE_CUSTOMERS',
              'DELETE_CONTENT',
              'VIEW_LOGS'
            ]
          }
        }
      },
      include: {
        admin: true
      }
    })
    console.log('✅ Admin user created:', adminUser.email)
    
    // Create audit log for admin creation
    await prisma.auditLog.create({
      data: {
        adminId: adminUser.admin.id,
        action: 'CREATE',
        entityType: 'USER',
        entityId: adminUser.id,
        changes: { message: 'Initial admin user created during seeding' },
        ipAddress: '127.0.0.1'
      }
    })
    console.log('✅ Audit log created for admin')
    
    // ==================== CREATE CUSTOMER ====================
    const customerPassword = await bcrypt.hash('Customer123!', 10)
    
    const customerUser = await prisma.user.create({
      data: {
        email: 'customer@example.com',
        password: customerPassword,
        phoneNumber: '+2348012345679',
        role: 'CUSTOMER',
        isActive: true,
        isVerified: true,
        customer: {
          create: {
            fullName: 'John Doe',
            avatar: 'https://randomuser.me/api/portraits/men/1.jpg',
            address: '123 Main Street',
            city: 'Lagos',
            state: 'Lagos',
            country: 'Nigeria'
          }
        }
      },
      include: {
        customer: true
      }
    })
    console.log('✅ Customer created:', customerUser.email)
    
    // ==================== CREATE ARTISAN ====================
    const artisanPassword = await bcrypt.hash('Artisan123!', 10)
    
    const artisanUser = await prisma.user.create({
      data: {
        email: 'artisan@example.com',
        password: artisanPassword,
        phoneNumber: '+2348012345680',
        role: 'ARTISAN',
        isActive: true,
        isVerified: true,
        artisan: {
          create: {
            businessName: 'Premium Handyman Services',
            businessLogo: 'https://randomuser.me/api/portraits/men/2.jpg',
            description: 'Professional handyman services for all your home needs. Specializing in plumbing, electrical work, and general repairs.',
            yearsOfExperience: 5,
            isAvailable: true,
            averageRating: 4.5,
            totalReviews: 12,
            isVerified: true,
            completedJobs: 45,
            address: '456 Market Street',
            city: 'Abuja',
            state: 'FCT'
          }
        }
      },
      include: {
        artisan: true
      }
    })
    console.log('✅ Artisan created:', artisanUser.email)
    
    // Create another artisan
    const artisan2Password = await bcrypt.hash('Artisan456!', 10)
    
    const artisanUser2 = await prisma.user.create({
      data: {
        email: 'artisan2@example.com',
        password: artisan2Password,
        phoneNumber: '+2348012345681',
        role: 'ARTISAN',
        isActive: true,
        isVerified: true,
        artisan: {
          create: {
            businessName: 'Elite Electrical Solutions',
            businessLogo: 'https://randomuser.me/api/portraits/women/1.jpg',
            description: 'Certified electrician with 10+ years experience. Expert in home and industrial electrical installations.',
            yearsOfExperience: 10,
            isAvailable: true,
            averageRating: 4.8,
            totalReviews: 34,
            isVerified: true,
            completedJobs: 128,
            address: '789 Power Road',
            city: 'Port Harcourt',
            state: 'Rivers'
          }
        }
      },
      include: {
        artisan: true
      }
    })
    console.log('✅ Second artisan created:', artisanUser2.email)
    
    // ==================== CREATE SERVICES ====================
    const service1 = await prisma.service.create({
      data: {
        artisanId: artisanUser.artisan.id,
        title: 'Plumbing Repair',
        description: 'Fix leaky faucets, pipes, and drainage issues',
        price: 15000,
        duration: 120,
        category: 'Plumbing',
        isActive: true
      }
    })
    console.log('✅ Service created:', service1.title)
    
    const service2 = await prisma.service.create({
      data: {
        artisanId: artisanUser.artisan.id,
        title: 'Electrical Wiring',
        description: 'Install and repair electrical systems',
        price: 20000,
        duration: 180,
        category: 'Electrical',
        isActive: true
      }
    })
    console.log('✅ Service created:', service2.title)
    
    const service3 = await prisma.service.create({
      data: {
        artisanId: artisanUser2.artisan.id,
        title: 'Complete Home Wiring',
        description: 'Full home electrical wiring and installation',
        price: 50000,
        duration: 480,
        category: 'Electrical',
        isActive: true
      }
    })
    console.log('✅ Service created:', service3.title)
    
    const service4 = await prisma.service.create({
      data: {
        artisanId: artisanUser2.artisan.id,
        title: 'Lighting Installation',
        description: 'Install chandeliers, ceiling fans, and modern lighting',
        price: 25000,
        duration: 180,
        category: 'Electrical',
        isActive: true
      }
    })
    console.log('✅ Service created:', service4.title)
    
    // ==================== CREATE BOOKINGS ====================
    const booking1 = await prisma.booking.create({
      data: {
        customerId: customerUser.customer.id,
        serviceId: service1.id,
        artisanId: artisanUser.artisan.id,
        status: 'COMPLETED',
        scheduledDate: new Date('2024-12-15T10:00:00Z'),
        notes: 'Need urgent plumbing repair for kitchen sink',
        totalPrice: service1.price
      }
    })
    console.log('✅ Booking created:', booking1.id)
    
    const booking2 = await prisma.booking.create({
      data: {
        customerId: customerUser.customer.id,
        serviceId: service2.id,
        artisanId: artisanUser.artisan.id,
        status: 'IN_PROGRESS',
        scheduledDate: new Date('2025-01-20T14:00:00Z'),
        notes: 'Install new lighting in living room',
        totalPrice: service2.price
      }
    })
    console.log('✅ Booking created:', booking2.id)
    
    const booking3 = await prisma.booking.create({
      data: {
        customerId: customerUser.customer.id,
        serviceId: service3.id,
        artisanId: artisanUser2.artisan.id,
        status: 'PENDING',
        scheduledDate: new Date('2025-01-25T09:00:00Z'),
        notes: 'Complete home wiring for new apartment',
        totalPrice: service3.price
      }
    })
    console.log('✅ Booking created:', booking3.id)
    
    // ==================== CREATE REVIEWS ====================
    const review1 = await prisma.review.create({
      data: {
        bookingId: booking1.id,
        customerId: customerUser.customer.id,
        artisanId: artisanUser.artisan.id,
        rating: 5,
        comment: 'Excellent service! Fixed my plumbing issues quickly and professionally.'
      }
    })
    console.log('✅ Review created for booking:', booking1.id)
    
    // Update artisan rating
    await prisma.artisan.update({
      where: { id: artisanUser.artisan.id },
      data: {
        averageRating: 4.7,
        totalReviews: 13
      }
    })
    
    // ==================== CREATE ADDITIONAL AUDIT LOGS ====================
    await prisma.auditLog.create({
      data: {
        adminId: adminUser.admin.id,
        action: 'CREATE',
        entityType: 'SERVICE',
        entityId: service1.id,
        changes: { service: service1.title, artisan: artisanUser.artisan.businessName },
        ipAddress: '192.168.1.1'
      }
    })
    
    await prisma.auditLog.create({
      data: {
        adminId: adminUser.admin.id,
        action: 'VERIFY',
        entityType: 'ARTISAN',
        entityId: artisanUser.artisan.id,
        changes: { verified: true, artisan: artisanUser.artisan.businessName },
        ipAddress: '192.168.1.1'
      }
    })
    
    console.log('✅ Additional audit logs created')
    
    // ==================== DISPLAY SUMMARY ====================
    console.log('\n' + '='.repeat(50))
    console.log('🎉 DATABASE SEED COMPLETED SUCCESSFULLY!')
    console.log('='.repeat(50))
    console.log('\n📊 Summary:')
    console.log(`• Admin: ${adminUser.email} (Password: Admin123!)`)
    console.log(`• Customer: ${customerUser.email} (Password: Customer123!)`)
    console.log(`• Artisans: ${artisanUser.email}, ${artisanUser2.email} (Passwords: Artisan123! / Artisan456!)`)
    console.log(`• Services: 4 services created`)
    console.log(`• Bookings: 3 bookings created`)
    console.log(`• Reviews: 1 review created`)
    console.log(`• Audit Logs: 3 logs created`)
    console.log('\n✨ You can now log in with these credentials!')
    
  } catch (error) {
    console.error('❌ Error during seeding:', error.message)
    if (error.code) {
      console.error('Error code:', error.code)
    }
  } finally {
    await prisma.$disconnect()
  }
}

main()