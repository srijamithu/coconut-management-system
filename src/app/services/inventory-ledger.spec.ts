import { TestBed } from '@angular/core/testing';
import { InventoryLedger } from './inventory-ledger';

describe('InventoryLedger', () => {
  let service: InventoryLedger;

  beforeEach(() => {

    localStorage.clear();

    TestBed.configureTestingModule({});
    service = TestBed.inject(InventoryLedger);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should calculate inventory using purchases and sales', () => {
    localStorage.setItem('coconut_inventory', JSON.stringify([
      // {
      //   id: 'STK001',
      //   cocnutType: 'Mature Coconut',
      //   quantity: 550,
      //   unit: 'Pieces',
      //   purchasePrice: 15,
      //   sellingPrice: 25,
      //   status: 'Available',
      // },
    ]));

    localStorage.setItem('coconut_purchases', JSON.stringify([
      {
        id: 'PUR001',
        supplierName: 'Test Supplier',
        coconutType: 'Mature Coconut',
        quantity: 100,
        unit: 'Pieces',
        purchasePrice: 20,
        totalAmount: 2000,
        purchaseDate: '2026-01-02',
      },
    ]));

    localStorage.setItem('coconut_sales', JSON.stringify([
      {
        id: 'SAL001',
        customerName: 'Test Customer',
        coconutType: 'Mature Coconut',
        quantity: 50,
        unit: 'Pieces',
        purchasePrice: 15,
        sellingPrice: 25,
        totalAmount: 1250,
        saleDate: '2026-01-03',
      },
    ]));

    const result = service.previewInventory();
    expect(result.success).toBe(true);

    const matureStock = result.calculatedStock.find(
      stock => stock.coconutType === 'Mature Coconut'
    );

    expect(matureStock?.quantity).toBe(550);
    expect(matureStock?.purchasePrice).toBe(15.83);
  });

  it('should not modify saved inventory, purchases,or sales', () => {
    const inventory = [
      {
        id: 'STK001',
        coconutType: 'Mature Coconut',
        quantity: 550,
        unit: 'Pieces',
        purchasePrice: 15.83,
        sellingPrice: 25,
        status: 'Available',
      },
    ];

    const purchases = [
      {
        id: 'PUR001',
        supplierName: 'Test Supplier',
        coconutType: 'Mature Coconut',
        quantity: 100,
        unit: 'Pieces',
        purchasePrice: 20,
        totalAmount: 2000,
        purchaseDate: '2026-01-02',
      },
    ];

    const sales = [
      {
        id: 'SAL001',
        customerName: 'Test Customer',
        coconutType: 'Mature Coconut',
        quantity: 50,
        unit: 'Pieces',
        purchasePrice: 15.83,
        sellingPrice: 25,
        totalAmount: 1250,
        saleDate: '2026-01-03',
      },
    ];

    localStorage.setItem('coconut_inventory', JSON.stringify(inventory));
    localStorage.setItem('coconut_purchases', JSON.stringify(purchases));
    localStorage.setItem('coconut_sales', JSON.stringify(sales));

    service.previewInventory();

    expect(JSON.parse(localStorage.getItem('coconut_inventory')!)).toEqual(inventory);
    expect(JSON.parse(localStorage.getItem('coconut_purchases')!)).toEqual(purchases);
    expect(JSON.parse(localStorage.getItem('coconut_sales')!)).toEqual(sales);
  });

it('should show Out of stock when all opening stock is sold', () => {
  const sales = [
    {
      id: 'SAL-TEST',
      customerName: 'TEST Customer',
      coconutType: 'Mature Coconut',
      quantity: 500,
      unit: 'Pieces',
      sellingPrice: 20,
      totalAmount: 10000,
      saleDate: '2026-01-01',
    },
  ];

  const result = service.previewInventory([], sales);

  expect(result.success).toBe(true);

  const matureStock = result.calculatedStock.find(
    stock => stock.coconutType === 'Mature Coconut'
  );

  expect(matureStock?.quantity).toBe(0);
  expect(matureStock?.status).toBe('Out of Stock');
   });
});
