import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InventoryLedger } from '../../services/inventory-ledger';

interface Stock {
  id: string;
  coconutType: string;
  quantity: number;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  status: string;
}

const SAMPLE_STOCKS: Stock[] = [
  {
    id: 'STK001',
    coconutType: 'Mature Coconut',
    quantity: 500,
    unit: 'Pieces',
    purchasePrice: 15,
    sellingPrice: 20,
    status: 'Available'
  },
  {
    id: 'STK002',
    coconutType: 'Tender Coconut',
    quantity: 300,
    unit: 'Pieces',
    purchasePrice: 20,
    sellingPrice: 30,
    status: 'Available'
  },
  {
    id: 'STK003',
    coconutType: 'Copra',
    quantity: 1000,
    unit: 'kg',
    purchasePrice: 100,
    sellingPrice: 0,
    status: 'Available'
  }
];

@Component({
  selector: 'app-inventory',
  imports: [FormsModule],
  templateUrl: './inventory.html',
  styleUrl: './inventory.scss',
})
export class Inventory {
  private readonly storageKey = 'coconut_inventory';

  readonly pageSize = 5;
  currentPage = 1;

  stocks: Stock[] = [];
  editingSellingPriceId: string | null = null;
  sellingPriceDraft = 0;
  sellingPriceError = '';

  constructor(private inventoryLedger: InventoryLedger) {
    const preview = this.inventoryLedger.previewInventory();

    if (preview.success) {
      this.stocks = preview.calculatedStock.map((stock) => ({
        ...stock,
        status: this.calculateStatus(Number(stock.quantity))
      }));
    } else {
      this.stocks = this.loadStocks().map((stock) => ({
        ...stock,
        status: this.calculateStatus(Number(stock.quantity))
      }));
      console.error('Inventory calculation failed:', preview.message);
    }
  }

  private _searchText = '';

  get searchText(): string {
    return this._searchText;
  }

  set searchText(value: string) {
    this._searchText = value;
    this.currentPage = 1;
  }

  get filteredStocks(): Stock[] {
    const search = this.searchText.trim().toLowerCase();

    if (!search) {
      return this.stocks;
    }

    return this.stocks.filter(
      (stock) =>
        stock.coconutType.toLowerCase().includes(search) ||
        stock.id.toLowerCase().includes(search)
    );
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredStocks.length / this.pageSize));
  }

  get pagedStocks(): Stock[] {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    return this.filteredStocks.slice(startIndex, startIndex + this.pageSize);
  }

  get isFirstPage(): boolean {
    return this.currentPage <= 1;
  }

  get isLastPage(): boolean {
    return this.currentPage >= this.totalPages;
  }

  get pageStart(): number {
    return (this.currentPage - 1) * this.pageSize + 1;
  }

  get pageEnd(): number {
    return Math.min(this.currentPage * this.pageSize, this.filteredStocks.length);
  }

  previousPage(): void {
    if (!this.isFirstPage) {
      this.currentPage--;
    }
  }

  nextPage(): void {
    if (!this.isLastPage) {
      this.currentPage++;
    }
  }

  editSellingPrice(stock: Stock): void {
    this.editingSellingPriceId = stock.id;
    this.sellingPriceDraft = stock.sellingPrice;
    this.sellingPriceError = '';
  }

  cancelSellingPriceEdit(): void {
    this.editingSellingPriceId = null;
    this.sellingPriceDraft = 0;
    this.sellingPriceError = '';
  }

  saveSellingPrice(stock: Stock): void {
    const price = Number(this.sellingPriceDraft);

    if (!Number.isFinite(price) || price <= 0) {
      this.sellingPriceError = 'Selling price must be greater than zero.';
      return;
    }

    if (price < Number(stock.purchasePrice)) {
      this.sellingPriceError = 'Selling price should not be lower than purchase price.';
      return;
    }

    const index = this.stocks.findIndex((item) => item.id === stock.id);
    if (index === -1) {
      this.cancelSellingPriceEdit();
      return;
    }

    this.stocks[index] = {
      ...this.stocks[index],
      sellingPrice: price,
      status: this.calculateStatus(Number(this.stocks[index].quantity))
    };

    this.inventoryLedger.saveSellingPrice(
      stock.coconutType,
      stock.unit,
      price
    );
    this.cancelSellingPriceEdit();
  }

  private calculateStatus(quantity: number): string {
    if (quantity === 0) {
      return 'Out of Stock';
    }

    let lowStockLimit = 50;

    try {
      const savedSettings = localStorage.getItem('coconut_inventory_setting');

      if (savedSettings) {
        const settings = JSON.parse(savedSettings)
        const configuredLimit = Number(settings.lowStockLimit);
        if (Number.isInteger(configuredLimit) && configuredLimit >= 1) {
          lowStockLimit = configuredLimit;
        }
      }
    } catch {
      console.error('Unable to load inventory settings.');
    }

    if (quantity <= lowStockLimit) {
      return 'Low Stock';
    }

    return 'Available';
  }

  private loadStocks(): Stock[] {
    try {
      const stored = localStorage.getItem(this.storageKey);

      if (!stored) {
        return this.getSampleStocks();
      }

      const parsed: unknown = JSON.parse(stored);

      if (!Array.isArray(parsed)) {
        return this.getSampleStocks();
      }

      const stocks = parsed.filter((stock): stock is Stock => this.isStock(stock));

      if (stocks.length === 0) {
        return this.getSampleStocks();
      }

      return stocks.map((stock) => ({
        ...stock,
        status: this.calculateStatus(Number(stock.quantity))
      }));
    } catch {
      return this.getSampleStocks();
    }
  }

  // private saveStocks(): void {
  //   try {
  //     const stored = localStorage.getItem(this.storageKey);
  //     let existing: unknown[] = [];

  //     if (stored) {
  //       const parsed: unknown = JSON.parse(stored);
  //       if (Array.isArray(parsed)) {
  //         existing = parsed;
  //       }
  //     }

  //     const merged = existing.map((item) => {
  //       if (typeof item !== 'object' || item === null) {
  //         return item;
  //       }

  //       const record = item as Record<string, unknown>;
  //       const match = this.stocks.find(
  //         (stock) =>
  //           stock.id === record['id'] ||
  //           (stock.coconutType === record['coconutType'] && stock.unit === record['unit'])
  //       );

  //       if (!match) {
  //         return item;
  //       }

  //       return {
  //         ...record,
  //         id: record['id'] ?? match.id,
  //         sellingPrice: match.sellingPrice
  //       };
  //     });

  //     for (const stock of this.stocks) {
  //       const exists = merged.some((item) => {
  //         if (typeof item !== 'object' || item === null) {
  //           return false;
  //         }
  //         const record = item as Record<string, unknown>;
  //         return (
  //           record['id'] === stock.id ||
  //           (record['coconutType'] === stock.coconutType && record['unit'] === stock.unit)
  //         );
  //       });

  //       if (!exists) {
  //         merged.push({
  //           id: stock.id,
  //           coconutType: stock.coconutType,
  //           quantity: stock.quantity,
  //           unit: stock.unit,
  //           purchasePrice: stock.purchasePrice,
  //           sellingPrice: stock.sellingPrice,
  //           status: stock.status
  //         });
  //       }
  //     }

  //     localStorage.setItem(this.storageKey, JSON.stringify(merged));
  //   } catch {}
  // }

  private getSampleStocks(): Stock[] {
    return SAMPLE_STOCKS.map((stock) => ({ ...stock }));
  }

  private isStock(value: unknown): value is Stock {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const stock = value as Record<string, unknown>;

    return (
      typeof stock['id'] === 'string' &&
      typeof stock['coconutType'] === 'string' &&
      typeof stock['quantity'] === 'number' &&
      typeof stock['unit'] === 'string' &&
      typeof stock['purchasePrice'] === 'number' &&
      typeof stock['sellingPrice'] === 'number' &&
      typeof stock['status'] === 'string'
    );
  }
}
