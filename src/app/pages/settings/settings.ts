import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-settings',
  imports: [FormsModule],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings {

  businessName = '';
  ownerName = '';
  phone = '';
  address = '';

  currency = 'INR';
  dateFormat = 'DD-MM-YYYY';
  language = 'English';

  lowStockLimit = 50;
  enableStockAlerts = true;

  constructor() {
    const savedProfile = localStorage.getItem('coconut_business_profile');

    if (savedProfile) {
      const profile = JSON.parse(savedProfile);

      this.businessName = profile.businessName ?? '';
      this.ownerName = profile.ownerName ?? '';
      this.phone = profile.phone ?? '';
      this.address = profile.address ?? '';
    }

    const savedGeneral = localStorage.getItem('coconut_general_settings');

    if (savedGeneral) {
      const general = JSON.parse(savedGeneral);

      this.currency = general.currency ?? 'INR';
      this.dateFormat = general.dateFormat ?? 'DD-MM-YYYY';
      this.language = general.language ?? 'English';
    }

     const savedInventory = localStorage.getItem('coconut_inventory_setting');

  if (savedInventory) {
    const inventory = JSON.parse(savedInventory);

    this.lowStockLimit = inventory.lowStockLimit ?? 50;
    this.enableStockAlerts = inventory.enabledStockAlerts ?? true;
  }

  }

  saveBusinessProfile(): void {
    const profile = {
      businessName: this.businessName,
      ownerName: this.ownerName,
      phone: this.phone,
      address: this.address
    };

    localStorage.setItem(
      'coconut_business_profile',
      JSON.stringify(profile)
    );

    alert('Business profile saved successfully!');
  }

  saveGeneralSettings(): void {
    const general = {
      currency: this.currency,
      dateFormat: this.dateFormat,
      language: this.language
    };

    localStorage.setItem(
      'coconut_general_settings',
      JSON.stringify(general)
    );

    alert('General Settings saved successfully!');
  }

  saveInventorySettings(): void {
    if (this.lowStockLimit < 1 || !Number.isInteger(Number(this.lowStockLimit))) {
      alert('Low stock limit must be a positive whole number.');
      return;
    }
    const settings = {
      lowStockLimit: Number(this.lowStockLimit),
      enableStockAlerts: this.enableStockAlerts
    };

    localStorage.setItem(
      'coconut_inventory_setting',
      JSON.stringify(settings)
    );

    alert('Inventory Settings saved successfully!');
  }
}
