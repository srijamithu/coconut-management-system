import { Component } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InventoryLedger, Stock } from '../../services/inventory-ledger';

interface Sale {
  id: string;
  customerName: string;
  coconutType:string;
  quantity: number;
  unit: string;
  purchasePrice?: number;
  sellingPrice: number;
  totalAmount: number;
  saleDate: string;
}

interface Purchase {
  id: string;
  supplierName: string;
  coconutType: string;
  quantity: number;
  unit: string;
  purchasePrice: number;
  totalAmount: number;
  purchaseDate: string;
}

interface Payment {
  id: string;
  customerName: string;
  saleId: string;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
  status: string;
}

@Component({
  selector: 'app-reports',
  imports: [FormsModule, DecimalPipe],
  templateUrl: './reports.html',
  styleUrl: './reports.scss',
})
export class Reports {

  private readonly storageKey = 'coconut_sales';
  private readonly purchaseStorageKey = 'coconut_purchases';
  private readonly paymentStorageKey = 'coconut_payments';
  // private inventoryLedger = new InventoryLedger();


  sales: Sale[] = [];
  purchases: Purchase[] = [];
  payments: Payment[] = [];
  currentStock: Stock[] = [];

  fromDate = '';
  toDate = '';

  appliedFromDate = '';
  appliedToDate = '';

  constructor(private inventoryLedger: InventoryLedger) {
    this.loadSales();
     this.loadPurchases();
     this.loadPayments();
     this.loadInventory();
  }

  private loadInventory(): void {
    const result = this.inventoryLedger.previewInventory();

    this.currentStock = result.success
    ? result.calculatedStock
    : [];
  }

  private loadSales(): void {
    try{
      const savedSales = localStorage.getItem(this.storageKey);

      if (savedSales) {
        const parsed: unknown =JSON.parse(savedSales);

        if (Array.isArray(parsed)) {
          this.sales = parsed;
        }
      }
    } catch {
      console.error('Unable to load sales reports.');
      this.sales = [];
    }
  }

  private loadPurchases(): void {
  try {
    const savedPurchases = localStorage.getItem(
      this.purchaseStorageKey
    );

    if (savedPurchases) {
      const parsed: unknown = JSON.parse(savedPurchases);

      if (Array.isArray(parsed)) {
        this.purchases = parsed;
      }
    }
  } catch {
    console.error('Unable to load purchase reports.');
    this.purchases = [];
  }
}

private loadPayments(): void {
  try {
    const savedPayments = localStorage.getItem(
      this.paymentStorageKey
    );

    if (savedPayments) {
      const parsed: unknown = JSON.parse(savedPayments);

      if(Array.isArray(parsed)) {
        this.payments = parsed;
      }
    }
  } catch {
    console.error('Unable to load payment reports.');
    this.payments = [];
  }
}

  get totalSales(): number {
    return this.filteredSales.reduce(
      (total, sale) => total + Number(sale.totalAmount || 0),
      0
    );
  }

  get totalProfit(): number {
    return this.filteredSales.reduce(
      (total, sale) => {
        if (sale.purchasePrice === undefined) {
          return total;
        }

        return total + 
        (sale.sellingPrice - sale.purchasePrice) * sale.quantity;
      },
      0
    );
  }

  getStockQuantity(coconutType: string, unit: string): number {
    return this.currentStock.find(
      stock => stock.coconutType === coconutType && stock.unit === unit
    )?.quantity ?? 0;
  }

  get totalCurrentStock(): number {
    return this.currentStock.reduce(
      (total, stock) => total + stock.quantity,
      0
    );
  }

  get filteredSales(): Sale[] {
    return this.sales.filter(sale => {
      const afterFromDate =
      !this.appliedFromDate || sale.saleDate >= this.appliedFromDate;

      const beforeToDate =
      !this.appliedFromDate || sale.saleDate <= this.appliedToDate;

      return afterFromDate && beforeToDate;
    });
  }

  applyDateFilter(): void {
    if (!this.fromDate && this.toDate && this.fromDate > this.toDate) {
      alert('From Date cannot be later than To Date.');
      return;
    }

    this.appliedFromDate = this.fromDate;
    this.appliedToDate = this.toDate;
  }

  get totalPurchases(): number {
    return this.filteredPurchases.reduce(
      (total, purchase) => total + Number(purchase.totalAmount || 0),
      0
    );
  }

  get filteredPurchases(): Purchase[] {
    return this.purchases.filter(purchase => {
      const afterFromDate = 
      !this.appliedFromDate || purchase.purchaseDate >= this.appliedFromDate;

      const beforeToDate =
      !this.appliedToDate || purchase.purchaseDate <= this.appliedToDate;

      return afterFromDate && beforeToDate;
    });
  }

  get formattedTotalPurchases(): string {
    return this.totalPurchases.toLocaleString('en-IN');
  }

  get totalTransactions(): number {
    return this.filteredSales.length;
  }

  get totalPurchaseTransactions(): number {
    return this.purchases.length;
  }

  get totalPaymentsReceived(): number {
    return this.filteredPayments
    .filter(payment =>
    ['paid', 'partial'].includes(payment.status.toLowerCase())
    )
    .reduce(
      (total, payment) => total + Number(payment.amount || 0),
      0
    );
  }

  get filteredPayments(): Payment[] {
    return this.payments.filter(payment => {
      const afterFromDate = 
      !this.appliedFromDate || payment.paymentDate >= this.appliedFromDate;

      const beforeToDate =
      !this.appliedToDate || payment.paymentDate <= this.appliedToDate;

      return afterFromDate && beforeToDate;
    });
  }

  get formattedTotalPayments(): string {
    return this.totalPaymentsReceived.toLocaleString('en-IN');
  }

  get latestSales(): Sale[] {
    return [...this.filteredSales]
    .sort((a, b) =>
    b.saleDate.localeCompare(a.saleDate)
  )
  .slice(0, 5);
  }

  get latestPurchases(): Purchase[] {
    return [...this.filteredPurchases]
    .sort((a, b) => 
    b.purchaseDate.localeCompare(a.purchaseDate)
  )
  .slice(0, 5);
  }

  get formattedTotalSales(): string {
    return this.totalSales.toLocaleString('en-IN');
  }
}
