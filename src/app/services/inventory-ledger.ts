import { Injectable } from '@angular/core';

export interface Purchase {
  id: string;
  supplierName: string;
  coconutType: string;
  quantity: number;
  unit: string;
  purchasePrice: number;
  totalAmount: number;
  purchaseDate: string;
}

export interface Sale{
  id: string;
  customerName: string;
  coconutType: string;
  quantity: number;
  unit: string;
  purchasePrice?: number;
  sellingPrice: number;
  totalAmount: number;
  saleDate: string;
}

interface OpeningStock {
  coconutType: string;
  quantity: number;
  unit: string;
  purchasePrice: number;
}

const OPENING_STOCK: OpeningStock[] = [
  {
    coconutType: 'Mature Coconut',
    quantity: 500,
    unit: 'Pieces',
    purchasePrice: 15,
    },
    {
      coconutType: 'Tender Coconut',
      quantity: 300,
      unit: 'Pieces',
      purchasePrice: 20,
    },
    {
      coconutType: 'Copra',
      quantity: 1000,
      unit: 'kg',
      purchasePrice: 100
    }
];
export interface Stock {
  id: string;
  coconutType: string;
  quantity: number;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  status: string;
}

export interface InventoryPreview {
  success: boolean;
  message: string;
  calculatedStock: Stock[];
}

@Injectable({
  providedIn: 'root',
})

export class InventoryLedger {
  private readonly inventoryKey = 'coconut_inventory';
  private readonly purchasesKey = 'coconut_purchases';
  private readonly salesKey = 'coconut_sales';
  private readonly sellingPricesKey = 'coconut_inventory_selling_prices';

  getInventory(): Stock[] {
    return this.readData<Stock>(this.inventoryKey);
  }

  getSellingPrices(): Record<string, number> {
    try {
      const data = localStorage.getItem(this.sellingPricesKey);
      return data ? JSON.parse(data) as Record<string, number> : {};
    } catch {
      throw new Error('Unable to read inventory selling prices.');
    }
  }

  saveSellingPrice(coconutType: string, unit: string, price: number): void {
    const sellingPrices = this.getSellingPrices();
    const key = `${coconutType}|${unit}`;

    sellingPrices[key] = price;

    localStorage.setItem(
      this.sellingPricesKey,
      JSON.stringify(sellingPrices)
    );
  }

  getPurchases(): Purchase[] {
    return this.readData<Purchase>(this.purchasesKey);
  }

  getSales(): Sale[] {
    return this.readData<Sale>(this.salesKey);
  }

  private readData<T>(key: string): T[] {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) as T[] : [];
    } catch {
      throw new Error(`Unable to read ${key} from local storage.`);
    }
  }

  previewInventory(
    purchasesOverride?: Purchase[],
    saleOverride?: Sale[],
  ): InventoryPreview {
    try {
      const purchases = purchasesOverride ?? this.getPurchases();
      const sales = saleOverride ?? this.getSales();
      const currentStock = this.getInventory();
      const sellingPrices = this.getSellingPrices();

      const ledger = OPENING_STOCK.map(stock => ({
        ...stock,
        totalCost: stock.quantity * stock.purchasePrice,
      }));

      const dates = [...new Set([
        ...purchases.map(p => p.purchaseDate),
        ...sales.map(s => s.saleDate),
      ])].sort();

      for (const date of dates) {
        const dailyPurchases = purchases
  .filter(p => p.purchaseDate === date)
  .sort((a, b) => a.id.localeCompare(b.id));

       const dailySales = sales
  .filter(s => s.saleDate === date)
  .sort((a, b) => a.id.localeCompare(b.id));

        for (const purchase of dailyPurchases) {
          const stock = ledger.find(
            item =>
              item.coconutType === purchase.coconutType &&
            item.unit === purchase.unit
          );

          if (!stock) {
            return {
              success: false,
              message: `Unknown opening stock for ${purchase.coconutType}.`,
              calculatedStock: [],
            };
          }

          stock.quantity += purchase.quantity;
          stock.totalCost += purchase.quantity * purchase.purchasePrice;
          stock.purchasePrice = stock.totalCost / stock.quantity;
        }

        for (const sale of dailySales) {
          const stock = ledger.find(
            item =>
              item.coconutType === sale.coconutType &&
            item.unit === sale.unit
          );

          if (!stock || stock.quantity < sale.quantity) {
            return {
              success: false,
              message: `Insufficient historical stock for ${sale.id}.`,
              calculatedStock: [],
            };
          }

          const averageCost = stock.purchasePrice;

          stock.quantity -= sale.quantity;
          stock.totalCost -= sale.quantity * averageCost;

          if (stock.quantity === 0) {
            stock.totalCost = 0;
          }

          stock.purchasePrice = 
          stock.quantity > 0
          ? stock.totalCost / stock.quantity
          : 0;
        }
      }

      const calculatedStock: Stock[] = ledger.map((item, index) => {
        const existing = currentStock.find(
          stock =>
            stock.coconutType === item.coconutType &&
          stock.unit === item.unit
        );

        return {
          id: existing?.id ?? `PREVIEW${index + 1}`,
          coconutType: item.coconutType,
          quantity: item.quantity,
          unit: item.unit,
          purchasePrice: Number(item.purchasePrice.toFixed(2)),
          sellingPrice: 
          sellingPrices[`${item.coconutType}|${item.unit}`] ??
          existing?.sellingPrice ?? 0,
          status: item.quantity > 0 ? 'Available' : 'Out of Stock',
        };
      });

      return {
        success: true,
        message: 'Inventory calculation completed.',
        calculatedStock,
      };
    } catch {
      return {
        success: false,
        message: 'Unable to calculated inventory.',
        calculatedStock: [],
      };
    }
  }
}

//       return {
//         success: true,
//         message: 'Data loaded successfully. Calculation is not yet implemented.',
//         calculatedStock: OPENING_STOCK.map((stock, index) => ({
//           id: `PREVIEW${index + 1}`,
//           ...stock,
//           sellingPrice: index === 0 ? 20 : 30,
//           status: 'Available',
//         })),
//       };
//     } catch (error) {
//       return {
//         success: false,
//         message: 'Unable to load inventory transactions.',
//         calculatedStock: [],
//       };
//     }
//   }
// }