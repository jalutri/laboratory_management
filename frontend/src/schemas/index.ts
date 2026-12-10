import { z } from 'zod';

export const sampleRegistrationSchema = z.object({
  productName: z.string().min(2, 'Product name must be at least 2 characters'),
  materialType: z.enum(['fish', 'shrimp', 'crab']),
  supplier: z.string().min(2, 'Supplier is required'),
  batchNumber: z.string().min(2, 'Batch number is required'),
  receivedDate: z.string().min(1, 'Received date is required'),
  quantity: z.coerce.number().positive('Quantity must be greater than 0'),
  unit: z.string().min(1, 'Unit is required'),
  priority: z.enum(['low', 'normal', 'high', 'urgent']),
  requestedTests: z
    .array(z.enum(['microbiology', 'chemical', 'physical']))
    .min(1, 'Select at least one test category'),
  notes: z.string().optional(),
});

export const testResultSchema = z.object({
  sampleId: z.string().min(1, 'Select a sample'),
  parameterId: z.string().min(1, 'Select a test parameter'),
  value: z.string().min(1, 'Enter test result value'),
  notes: z.string().optional(),
});

export const equipmentSchema = z.object({
  name: z.string().min(2, 'Equipment name is required'),
  category: z.string().min(1, 'Category is required'),
  manufacturer: z.string().min(1, 'Manufacturer is required'),
  model: z.string().min(1, 'Model is required'),
  serialNumber: z.string().min(1, 'Serial number is required'),
  location: z.string().min(1, 'Location is required'),
  purchaseDate: z.string().min(1, 'Purchase date is required'),
  warrantyExpiry: z.string().optional(),
  notes: z.string().optional(),
});
