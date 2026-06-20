export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Atisan API',
    version: '1.0.0',
    description: 'Backend API for the Atisan artisan marketplace.'
  },
  servers: [
    {
      url: process.env.API_BASE_URL || 'http://localhost:3000',
      description: 'Configured API server'
    }
  ],
  tags: [
    { name: 'Health' },
    { name: 'Auth' },
    { name: 'Users' },
    { name: 'Customers' },
    { name: 'Artisans' },
    { name: 'Services' },
    { name: 'Bookings' },
    { name: 'Reviews' },
    { name: 'Search' },
    { name: 'Chat' },
    { name: 'Payments' },
    { name: 'Admin' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT'
      }
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          errors: {
            type: 'array',
            items: { type: 'string' }
          }
        }
      },
      SuccessMessage: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' }
        }
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          phoneNumber: { type: 'string', nullable: true },
          role: { type: 'string', enum: ['CUSTOMER', 'ARTISAN', 'ADMIN'] },
          isActive: { type: 'boolean' },
          isVerified: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      Artisan: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          userId: { type: 'string', format: 'uuid' },
          businessName: { type: 'string' },
          description: { type: 'string', nullable: true },
          yearsOfExperience: { type: 'integer', nullable: true },
          isAvailable: { type: 'boolean' },
          averageRating: { type: 'number' },
          totalReviews: { type: 'integer' },
          isVerified: { type: 'boolean' },
          completedJobs: { type: 'integer' },
          city: { type: 'string', nullable: true },
          state: { type: 'string', nullable: true }
        }
      },
      Service: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          artisanId: { type: 'string', format: 'uuid' },
          title: { type: 'string' },
          description: { type: 'string', nullable: true },
          price: { type: 'number' },
          duration: { type: 'integer', nullable: true },
          category: { type: 'string' },
          isActive: { type: 'boolean' }
        }
      },
      Booking: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          customerId: { type: 'string', format: 'uuid' },
          serviceId: { type: 'string', format: 'uuid' },
          artisanId: { type: 'string', format: 'uuid' },
          status: {
            type: 'string',
            enum: ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED']
          },
          scheduledDate: { type: 'string', format: 'date-time' },
          notes: { type: 'string', nullable: true },
          totalPrice: { type: 'number' }
        }
      },
      Review: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          bookingId: { type: 'string', format: 'uuid' },
          customerId: { type: 'string', format: 'uuid' },
          artisanId: { type: 'string', format: 'uuid' },
          rating: { type: 'integer', minimum: 1, maximum: 5 },
          comment: { type: 'string', nullable: true }
        }
      },
      Payment: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          bookingId: { type: 'string', format: 'uuid' },
          provider: { type: 'string', example: 'PAYSTACK' },
          reference: { type: 'string' },
          status: { type: 'string', enum: ['PENDING', 'SUCCESS', 'FAILED', 'ABANDONED', 'REFUNDED'] },
          amount: { type: 'integer', description: 'Amount in kobo' },
          currency: { type: 'string', example: 'NGN' },
          authorizationUrl: { type: 'string', nullable: true },
          accessCode: { type: 'string', nullable: true }
        }
      },
      Conversation: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          bookingId: { type: 'string', format: 'uuid', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      Message: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          conversationId: { type: 'string', format: 'uuid' },
          senderId: { type: 'string', format: 'uuid' },
          content: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' }
        }
      }
    },
    responses: {
      Unauthorized: {
        description: 'Authentication required or token invalid',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' }
          }
        }
      },
      Forbidden: {
        description: 'Authenticated user does not have permission',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' }
          }
        }
      },
      NotFound: {
        description: 'Resource not found',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' }
          }
        }
      },
      ValidationError: {
        description: 'Validation failed',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' }
          }
        }
      }
    }
  },
  paths: {}
};

const jsonResponse = (schema) => ({
  'application/json': {
    schema
  }
});

const dataResponse = (schema) => ({
  type: 'object',
  properties: {
    success: { type: 'boolean', example: true },
    data: schema
  }
});

const listResponse = (schema) => ({
  type: 'object',
  properties: {
    success: { type: 'boolean', example: true },
    count: { type: 'integer' },
    data: {
      type: 'array',
      items: schema
    }
  }
});

const uuidParam = (name, description) => ({
  name,
  in: 'path',
  required: true,
  description,
  schema: { type: 'string', format: 'uuid' }
});

const bearer = [{ bearerAuth: [] }];

openApiSpec.paths = {
  '/api/health': {
    get: {
      tags: ['Health'],
      summary: 'Check API health',
      responses: {
        200: {
          description: 'Server health status',
          content: jsonResponse({
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
              timestamp: { type: 'string', format: 'date-time' }
            }
          })
        }
      }
    }
  },
  '/api/auth/register': {
    post: {
      tags: ['Auth'],
      summary: 'Register a customer or artisan account',
      requestBody: {
        required: true,
        content: jsonResponse({
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 6 },
            phoneNumber: { type: 'string' },
            fullName: { type: 'string' },
            role: { type: 'string', enum: ['CUSTOMER', 'ARTISAN'], default: 'CUSTOMER' }
          }
        })
      },
      responses: {
        201: { description: 'Registration successful', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/User' })) },
        400: { $ref: '#/components/responses/ValidationError' }
      }
    }
  },
  '/api/auth/login': {
    post: {
      tags: ['Auth'],
      summary: 'Log in and receive a JWT',
      requestBody: {
        required: true,
        content: jsonResponse({
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string' }
          }
        })
      },
      responses: {
        200: {
          description: 'Login successful',
          content: jsonResponse({
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              token: { type: 'string' },
              user: { $ref: '#/components/schemas/User' }
            }
          })
        },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' }
      }
    }
  },
  '/api/auth/me': {
    get: {
      tags: ['Auth'],
      summary: 'Get current authenticated user',
      security: bearer,
      responses: {
        200: { description: 'Current user', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/User' })) },
        401: { $ref: '#/components/responses/Unauthorized' }
      }
    }
  },
  '/api/auth/forgot-password': {
    post: {
      tags: ['Auth'],
      summary: 'Request a password reset email',
      requestBody: {
        required: true,
        content: jsonResponse({
          type: 'object',
          required: ['email'],
          properties: { email: { type: 'string', format: 'email' } }
        })
      },
      responses: {
        200: { description: 'Password reset response', content: jsonResponse({ $ref: '#/components/schemas/SuccessMessage' }) }
      }
    }
  },
  '/api/auth/reset-password': {
    post: {
      tags: ['Auth'],
      summary: 'Reset password using token',
      requestBody: {
        required: true,
        content: jsonResponse({
          type: 'object',
          required: ['token', 'newPassword'],
          properties: {
            token: { type: 'string' },
            newPassword: { type: 'string', minLength: 6 }
          }
        })
      },
      responses: {
        200: { description: 'Password reset successful', content: jsonResponse({ $ref: '#/components/schemas/SuccessMessage' }) },
        400: { $ref: '#/components/responses/ValidationError' }
      }
    }
  },
  '/api/auth/change-password': {
    post: {
      tags: ['Auth'],
      summary: 'Change password for current user',
      security: bearer,
      requestBody: {
        required: true,
        content: jsonResponse({
          type: 'object',
          required: ['currentPassword', 'newPassword'],
          properties: {
            currentPassword: { type: 'string' },
            newPassword: { type: 'string', minLength: 6 }
          }
        })
      },
      responses: {
        200: { description: 'Password changed', content: jsonResponse({ $ref: '#/components/schemas/SuccessMessage' }) },
        401: { $ref: '#/components/responses/Unauthorized' }
      }
    }
  },
  '/api/auth/verify-email/{token}': {
    get: {
      tags: ['Auth'],
      summary: 'Verify an email address using the emailed token',
      parameters: [
        { name: 'token', in: 'path', required: true, schema: { type: 'string' } }
      ],
      responses: {
        200: { description: 'Email verified', content: jsonResponse({ $ref: '#/components/schemas/SuccessMessage' }) },
        400: { $ref: '#/components/responses/ValidationError' }
      }
    }
  },
  '/api/auth/resend-verification': {
    post: {
      tags: ['Auth'],
      summary: 'Resend account verification email',
      requestBody: {
        required: true,
        content: jsonResponse({
          type: 'object',
          required: ['email'],
          properties: { email: { type: 'string', format: 'email' } }
        })
      },
      responses: {
        200: { description: 'Verification email resent', content: jsonResponse({ $ref: '#/components/schemas/SuccessMessage' }) },
        404: { $ref: '#/components/responses/NotFound' }
      }
    }
  },
  '/api/users': {
    get: {
      tags: ['Users'],
      summary: 'List all users as an admin',
      security: bearer,
      responses: {
        200: { description: 'User list', content: jsonResponse(listResponse({ $ref: '#/components/schemas/User' })) },
        403: { $ref: '#/components/responses/Forbidden' }
      }
    },
    post: {
      tags: ['Users'],
      summary: 'Create a user',
      requestBody: {
        required: true,
        content: jsonResponse({
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 6 },
            phoneNumber: { type: 'string' },
            role: { type: 'string', enum: ['CUSTOMER', 'ARTISAN', 'ADMIN'] }
          }
        })
      },
      responses: {
        201: { description: 'User created', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/User' })) },
        400: { $ref: '#/components/responses/ValidationError' }
      }
    }
  },
  '/api/users/{id}': {
    get: {
      tags: ['Users'],
      summary: 'Get user by ID',
      security: bearer,
      parameters: [uuidParam('id', 'User ID')],
      responses: {
        200: { description: 'User details', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/User' })) },
        404: { $ref: '#/components/responses/NotFound' }
      }
    },
    put: {
      tags: ['Users'],
      summary: 'Update user by ID',
      security: bearer,
      parameters: [uuidParam('id', 'User ID')],
      responses: {
        200: { description: 'User updated', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/User' })) },
        401: { $ref: '#/components/responses/Unauthorized' }
      }
    },
    delete: {
      tags: ['Users'],
      summary: 'Delete user as an admin',
      security: bearer,
      parameters: [uuidParam('id', 'User ID')],
      responses: {
        200: { description: 'User deleted', content: jsonResponse({ $ref: '#/components/schemas/SuccessMessage' }) },
        403: { $ref: '#/components/responses/Forbidden' }
      }
    }
  },
  '/api/customers': {
    get: {
      tags: ['Customers'],
      summary: 'List customers',
      responses: {
        200: { description: 'Customer list' }
      }
    },
    post: {
      tags: ['Customers'],
      summary: 'Create customer profile for current user',
      security: bearer,
      responses: {
        201: { description: 'Customer profile created' },
        401: { $ref: '#/components/responses/Unauthorized' }
      }
    }
  },
  '/api/customers/{id}': {
    get: {
      tags: ['Customers'],
      summary: 'Get customer by ID',
      parameters: [uuidParam('id', 'Customer ID')],
      responses: {
        200: { description: 'Customer details' },
        404: { $ref: '#/components/responses/NotFound' }
      }
    },
    put: {
      tags: ['Customers'],
      summary: 'Update customer profile',
      security: bearer,
      parameters: [uuidParam('id', 'Customer ID')],
      responses: {
        200: { description: 'Customer updated' },
        401: { $ref: '#/components/responses/Unauthorized' }
      }
    },
    delete: {
      tags: ['Customers'],
      summary: 'Delete customer profile',
      security: bearer,
      parameters: [uuidParam('id', 'Customer ID')],
      responses: {
        200: { description: 'Customer deleted' },
        403: { $ref: '#/components/responses/Forbidden' }
      }
    }
  },
  '/api/artisans': {
    get: {
      tags: ['Artisans'],
      summary: 'List artisans',
      responses: {
        200: { description: 'Artisan list', content: jsonResponse(listResponse({ $ref: '#/components/schemas/Artisan' })) }
      }
    },
    post: {
      tags: ['Artisans'],
      summary: 'Create artisan profile for current user',
      security: bearer,
      requestBody: {
        required: true,
        content: jsonResponse({
          type: 'object',
          required: ['businessName'],
          properties: {
            businessName: { type: 'string' },
            businessLogo: { type: 'string' },
            description: { type: 'string' },
            yearsOfExperience: { type: 'integer' },
            address: { type: 'string' },
            city: { type: 'string' },
            state: { type: 'string' },
            locationLat: { type: 'number' },
            locationLng: { type: 'number' }
          }
        })
      },
      responses: {
        201: { description: 'Artisan profile created', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Artisan' })) },
        401: { $ref: '#/components/responses/Unauthorized' }
      }
    }
  },
  '/api/artisans/search': {
    get: {
      tags: ['Artisans'],
      summary: 'Search artisans',
      parameters: [
        { name: 'city', in: 'query', schema: { type: 'string' } },
        { name: 'state', in: 'query', schema: { type: 'string' } },
        { name: 'search', in: 'query', schema: { type: 'string' } }
      ],
      responses: {
        200: { description: 'Artisan search results', content: jsonResponse(listResponse({ $ref: '#/components/schemas/Artisan' })) }
      }
    }
  },
  '/api/artisans/{id}': {
    get: {
      tags: ['Artisans'],
      summary: 'Get artisan by ID',
      parameters: [uuidParam('id', 'Artisan ID')],
      responses: {
        200: { description: 'Artisan details', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Artisan' })) },
        404: { $ref: '#/components/responses/NotFound' }
      }
    },
    put: {
      tags: ['Artisans'],
      summary: 'Update artisan profile',
      security: bearer,
      parameters: [uuidParam('id', 'Artisan ID')],
      responses: {
        200: { description: 'Artisan updated', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Artisan' })) },
        403: { $ref: '#/components/responses/Forbidden' }
      }
    },
    delete: {
      tags: ['Artisans'],
      summary: 'Delete artisan profile',
      security: bearer,
      parameters: [uuidParam('id', 'Artisan ID')],
      responses: {
        200: { description: 'Artisan deleted', content: jsonResponse({ $ref: '#/components/schemas/SuccessMessage' }) },
        403: { $ref: '#/components/responses/Forbidden' }
      }
    }
  },
  '/api/artisans/{id}/availability': {
    get: {
      tags: ['Artisans'],
      summary: 'Get artisan availability for a date',
      parameters: [
        uuidParam('id', 'Artisan ID'),
        { name: 'date', in: 'query', required: true, schema: { type: 'string', example: '2026-06-20' } },
        { name: 'serviceId', in: 'query', schema: { type: 'string', format: 'uuid' } }
      ],
      responses: {
        200: {
          description: 'Availability slots',
          content: jsonResponse(dataResponse({
            type: 'object',
            properties: {
              artisanId: { type: 'string', format: 'uuid' },
              date: { type: 'string' },
              available: { type: 'boolean' },
              slots: { type: 'array', items: { type: 'string', example: '09:00' } }
            }
          }))
        }
      }
    }
  },
  '/api/services': {
    get: {
      tags: ['Services'],
      summary: 'List services',
      parameters: [
        { name: 'category', in: 'query', schema: { type: 'string' } },
        { name: 'city', in: 'query', schema: { type: 'string' } },
        { name: 'state', in: 'query', schema: { type: 'string' } },
        { name: 'minPrice', in: 'query', schema: { type: 'number' } },
        { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
        { name: 'search', in: 'query', schema: { type: 'string' } }
      ],
      responses: {
        200: { description: 'Service list', content: jsonResponse(listResponse({ $ref: '#/components/schemas/Service' })) }
      }
    },
    post: {
      tags: ['Services'],
      summary: 'Create a service as an artisan',
      security: bearer,
      requestBody: {
        required: true,
        content: jsonResponse({
          type: 'object',
          required: ['title', 'price', 'category'],
          properties: {
            title: { type: 'string' },
            description: { type: 'string' },
            price: { type: 'number' },
            duration: { type: 'integer', description: 'Duration in minutes' },
            category: { type: 'string' }
          }
        })
      },
      responses: {
        201: { description: 'Service created', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Service' })) },
        403: { $ref: '#/components/responses/Forbidden' }
      }
    }
  },
  '/api/services/me/services': {
    get: {
      tags: ['Services'],
      summary: 'List current artisan services',
      security: bearer,
      responses: {
        200: { description: 'Current artisan services', content: jsonResponse(listResponse({ $ref: '#/components/schemas/Service' })) }
      }
    }
  },
  '/api/services/{id}': {
    get: {
      tags: ['Services'],
      summary: 'Get service by ID',
      parameters: [uuidParam('id', 'Service ID')],
      responses: {
        200: { description: 'Service details', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Service' })) },
        404: { $ref: '#/components/responses/NotFound' }
      }
    },
    put: {
      tags: ['Services'],
      summary: 'Update own service',
      security: bearer,
      parameters: [uuidParam('id', 'Service ID')],
      responses: {
        200: { description: 'Service updated', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Service' })) },
        403: { $ref: '#/components/responses/Forbidden' }
      }
    },
    delete: {
      tags: ['Services'],
      summary: 'Delete own service',
      security: bearer,
      parameters: [uuidParam('id', 'Service ID')],
      responses: {
        200: { description: 'Service deleted', content: jsonResponse({ $ref: '#/components/schemas/SuccessMessage' }) }
      }
    }
  },
  '/api/bookings': {
    post: {
      tags: ['Bookings'],
      summary: 'Create a booking as a customer',
      security: bearer,
      requestBody: {
        required: true,
        content: jsonResponse({
          type: 'object',
          required: ['serviceId', 'scheduledDate'],
          properties: {
            serviceId: { type: 'string', format: 'uuid' },
            scheduledDate: { type: 'string', format: 'date-time' },
            notes: { type: 'string' }
          }
        })
      },
      responses: {
        201: { description: 'Booking created', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Booking' })) },
        409: { description: 'Booking conflict', content: jsonResponse({ $ref: '#/components/schemas/ErrorResponse' }) }
      }
    }
  },
  '/api/bookings/my-bookings': {
    get: {
      tags: ['Bookings'],
      summary: 'List current customer bookings',
      security: bearer,
      parameters: [{ name: 'status', in: 'query', schema: { type: 'string' } }],
      responses: {
        200: { description: 'Customer bookings', content: jsonResponse(listResponse({ $ref: '#/components/schemas/Booking' })) }
      }
    }
  },
  '/api/bookings/artisan-bookings': {
    get: {
      tags: ['Bookings'],
      summary: 'List current artisan bookings',
      security: bearer,
      parameters: [{ name: 'status', in: 'query', schema: { type: 'string' } }],
      responses: {
        200: { description: 'Artisan bookings', content: jsonResponse(listResponse({ $ref: '#/components/schemas/Booking' })) }
      }
    }
  },
  '/api/bookings/{id}': {
    get: {
      tags: ['Bookings'],
      summary: 'Get booking by ID',
      security: bearer,
      parameters: [uuidParam('id', 'Booking ID')],
      responses: {
        200: { description: 'Booking details', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Booking' })) },
        403: { $ref: '#/components/responses/Forbidden' }
      }
    }
  },
  '/api/bookings/{id}/status': {
    patch: {
      tags: ['Bookings'],
      summary: 'Update booking status as artisan',
      security: bearer,
      parameters: [uuidParam('id', 'Booking ID')],
      requestBody: {
        required: true,
        content: jsonResponse({
          type: 'object',
          required: ['status'],
          properties: {
            status: { type: 'string', enum: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED'] }
          }
        })
      },
      responses: {
        200: { description: 'Booking status updated', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Booking' })) }
      }
    }
  },
  '/api/bookings/{id}/cancel': {
    post: {
      tags: ['Bookings'],
      summary: 'Cancel current customer booking',
      security: bearer,
      parameters: [uuidParam('id', 'Booking ID')],
      responses: {
        200: { description: 'Booking cancelled', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Booking' })) }
      }
    }
  },
  '/api/reviews': {
    post: {
      tags: ['Reviews'],
      summary: 'Create a review for a completed booking',
      security: bearer,
      requestBody: {
        required: true,
        content: jsonResponse({
          type: 'object',
          required: ['bookingId', 'rating'],
          properties: {
            bookingId: { type: 'string', format: 'uuid' },
            rating: { type: 'integer', minimum: 1, maximum: 5 },
            comment: { type: 'string' }
          }
        })
      },
      responses: {
        201: { description: 'Review created', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Review' })) }
      }
    }
  },
  '/api/reviews/artisan/{artisanId}': {
    get: {
      tags: ['Reviews'],
      summary: 'List reviews for an artisan',
      parameters: [uuidParam('artisanId', 'Artisan ID')],
      responses: {
        200: { description: 'Artisan reviews', content: jsonResponse(listResponse({ $ref: '#/components/schemas/Review' })) }
      }
    }
  },
  '/api/reviews/{id}': {
    put: {
      tags: ['Reviews'],
      summary: 'Update own review',
      security: bearer,
      parameters: [uuidParam('id', 'Review ID')],
      responses: {
        200: { description: 'Review updated', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Review' })) }
      }
    }
  },
  '/api/search': {
    get: {
      tags: ['Search'],
      summary: 'Search artisans and services',
      parameters: [
        { name: 'query', in: 'query', schema: { type: 'string' } },
        { name: 'category', in: 'query', schema: { type: 'string' } },
        { name: 'city', in: 'query', schema: { type: 'string' } },
        { name: 'state', in: 'query', schema: { type: 'string' } },
        { name: 'minRating', in: 'query', schema: { type: 'number' } },
        { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
        { name: 'type', in: 'query', schema: { type: 'string', enum: ['all', 'services', 'artisans'] } }
      ],
      responses: {
        200: { description: 'Search results' }
      }
    }
  },
  '/api/search/categories': {
    get: {
      tags: ['Search'],
      summary: 'List service categories',
      responses: {
        200: { description: 'Categories' }
      }
    }
  },
  '/api/chats/conversations': {
    get: {
      tags: ['Chat'],
      summary: 'List current user conversations',
      security: bearer,
      responses: {
        200: { description: 'Conversations', content: jsonResponse(listResponse({ $ref: '#/components/schemas/Conversation' })) }
      }
    },
    post: {
      tags: ['Chat'],
      summary: 'Create or get booking conversation',
      security: bearer,
      requestBody: {
        required: true,
        content: jsonResponse({
          type: 'object',
          required: ['bookingId'],
          properties: { bookingId: { type: 'string', format: 'uuid' } }
        })
      },
      responses: {
        200: { description: 'Conversation', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Conversation' })) }
      }
    }
  },
  '/api/chats/conversations/{id}/messages': {
    get: {
      tags: ['Chat'],
      summary: 'List conversation messages',
      security: bearer,
      parameters: [
        uuidParam('id', 'Conversation ID'),
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } }
      ],
      responses: {
        200: { description: 'Messages', content: jsonResponse(listResponse({ $ref: '#/components/schemas/Message' })) }
      }
    }
  },
  '/api/chats/conversations/{id}/read': {
    patch: {
      tags: ['Chat'],
      summary: 'Mark conversation as read',
      security: bearer,
      parameters: [uuidParam('id', 'Conversation ID')],
      responses: {
        200: { description: 'Conversation read marker updated' }
      }
    }
  },
  '/api/payments/bookings/{bookingId}/initialize': {
    post: {
      tags: ['Payments'],
      summary: 'Initialize Paystack payment for a booking',
      security: bearer,
      parameters: [uuidParam('bookingId', 'Booking ID')],
      responses: {
        201: { description: 'Payment initialized', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Payment' })) },
        409: { description: 'Booking already paid', content: jsonResponse({ $ref: '#/components/schemas/ErrorResponse' }) }
      }
    }
  },
  '/api/payments/verify/{reference}': {
    get: {
      tags: ['Payments'],
      summary: 'Verify Paystack payment by reference',
      security: bearer,
      parameters: [
        { name: 'reference', in: 'path', required: true, schema: { type: 'string' } }
      ],
      responses: {
        200: { description: 'Payment verification result', content: jsonResponse(dataResponse({ $ref: '#/components/schemas/Payment' })) }
      }
    }
  },
  '/api/payments/bookings/{bookingId}': {
    get: {
      tags: ['Payments'],
      summary: 'List payments for a booking',
      security: bearer,
      parameters: [uuidParam('bookingId', 'Booking ID')],
      responses: {
        200: { description: 'Booking payments', content: jsonResponse(listResponse({ $ref: '#/components/schemas/Payment' })) }
      }
    }
  },
  '/api/payments/webhook': {
    post: {
      tags: ['Payments'],
      summary: 'Paystack webhook endpoint',
      description: 'Paystack calls this endpoint. It validates the x-paystack-signature header.',
      responses: {
        200: { description: 'Webhook accepted' },
        401: { description: 'Invalid signature' }
      }
    }
  },
  '/api/admin/stats': {
    get: {
      tags: ['Admin'],
      summary: 'Get admin dashboard stats',
      security: bearer,
      responses: {
        200: { description: 'Dashboard stats' },
        403: { $ref: '#/components/responses/Forbidden' }
      }
    }
  },
  '/api/admin/users': {
    get: {
      tags: ['Admin'],
      summary: 'List users for admin management',
      security: bearer,
      parameters: [
        { name: 'role', in: 'query', schema: { type: 'string', enum: ['CUSTOMER', 'ARTISAN', 'ADMIN'] } },
        { name: 'isActive', in: 'query', schema: { type: 'boolean' } },
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'search', in: 'query', schema: { type: 'string' } }
      ],
      responses: {
        200: { description: 'Admin users list' }
      }
    }
  },
  '/api/admin/users/{id}': {
    get: {
      tags: ['Admin'],
      summary: 'Get admin user details',
      security: bearer,
      parameters: [uuidParam('id', 'User ID')],
      responses: {
        200: { description: 'User details' }
      }
    },
    delete: {
      tags: ['Admin'],
      summary: 'Delete non-admin user',
      security: bearer,
      parameters: [uuidParam('id', 'User ID')],
      responses: {
        200: { description: 'User deleted' }
      }
    }
  },
  '/api/admin/users/{id}/toggle-status': {
    patch: {
      tags: ['Admin'],
      summary: 'Activate or deactivate user',
      security: bearer,
      parameters: [uuidParam('id', 'User ID')],
      responses: {
        200: { description: 'User status updated' }
      }
    }
  },
  '/api/admin/services': {
    get: {
      tags: ['Admin'],
      summary: 'List services for admin management',
      security: bearer,
      responses: {
        200: { description: 'Admin services list' }
      }
    }
  },
  '/api/admin/services/{id}/toggle-status': {
    patch: {
      tags: ['Admin'],
      summary: 'Activate or deactivate service',
      security: bearer,
      parameters: [uuidParam('id', 'Service ID')],
      responses: {
        200: { description: 'Service status updated' }
      }
    }
  },
  '/api/admin/bookings': {
    get: {
      tags: ['Admin'],
      summary: 'List bookings for admin management',
      security: bearer,
      responses: {
        200: { description: 'Admin bookings list' }
      }
    }
  },
  '/api/admin/bookings/{id}/status': {
    patch: {
      tags: ['Admin'],
      summary: 'Update booking status as admin',
      security: bearer,
      parameters: [uuidParam('id', 'Booking ID')],
      responses: {
        200: { description: 'Booking status updated' }
      }
    }
  },
  '/api/admin/audit-logs': {
    get: {
      tags: ['Admin'],
      summary: 'List audit logs',
      security: bearer,
      responses: {
        200: { description: 'Audit logs' }
      }
    }
  },
  '/api/admin/audit-logs/summary': {
    get: {
      tags: ['Admin'],
      summary: 'Get audit log summary',
      security: bearer,
      responses: {
        200: { description: 'Audit summary' }
      }
    }
  },
  '/api/admin/artisans': {
    get: {
      tags: ['Admin'],
      summary: 'List artisans for admin management',
      security: bearer,
      responses: {
        200: { description: 'Admin artisans list' }
      }
    }
  },
  '/api/admin/artisans/{id}/verify': {
    patch: {
      tags: ['Admin'],
      summary: 'Verify an artisan',
      security: bearer,
      parameters: [uuidParam('id', 'Artisan ID')],
      responses: {
        200: { description: 'Artisan verified' }
      }
    }
  }
};
