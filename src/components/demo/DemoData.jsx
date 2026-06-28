import { format, addDays, startOfWeek, subDays } from "date-fns";

export const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");
export const today = format(new Date(), "yyyy-MM-dd");
export const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");
export const twoDaysAgo = format(subDays(new Date(), 2), "yyyy-MM-dd");
export const threeDaysAgo = format(subDays(new Date(), 3), "yyyy-MM-dd");

export function wd(daysFromMonday) {
  return format(addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), daysFromMonday), "yyyy-MM-dd");
}

// ─── EMPLOYEES ───────────────────────────────────────────────────────────────
export const DEMO_EMPLOYEES = [
  // Management
  { first_name: "Joe", last_name: "Martino", role: "owner", status: "active", default_hourly_rate: 0, is_full_time: true, department: "Management", position: "Owner", email: "joe@joespizza.com", phone: "555-0100", hire_date: "2018-03-01" },
  { first_name: "Angela", last_name: "Rossi", role: "general_manager", status: "active", default_hourly_rate: 26, is_full_time: true, department: "Management", position: "General Manager", email: "angela@joespizza.com", phone: "555-0101", hire_date: "2019-06-15" },
  { first_name: "Marco", last_name: "DiLuca", role: "kitchen_manager", status: "active", default_hourly_rate: 22, is_full_time: true, department: "Kitchen", position: "Kitchen Manager", email: "marco@joespizza.com", phone: "555-0102", hire_date: "2020-01-20" },
  { first_name: "Tiffany", last_name: "Brooks", role: "foh_manager", status: "active", default_hourly_rate: 20, is_full_time: true, department: "Front of House", position: "Shift Lead", email: "tiffany@joespizza.com", phone: "555-0103", hire_date: "2021-04-12" },
  // FOH / Servers
  { first_name: "Mike", last_name: "Caruso", role: "employee", status: "active", default_hourly_rate: 14, is_full_time: false, department: "Front of House", position: "Server", email: "mike@joespizza.com", hire_date: "2022-08-01" },
  { first_name: "Destiny", last_name: "Washington", role: "employee", status: "active", default_hourly_rate: 14, is_full_time: false, department: "Front of House", position: "Server", email: "destiny@joespizza.com", hire_date: "2023-01-15" },
  { first_name: "Ryan", last_name: "Kowalski", role: "employee", status: "active", default_hourly_rate: 14, is_full_time: false, department: "Front of House", position: "Server", email: "ryan@joespizza.com", hire_date: "2022-11-01" },
  { first_name: "Vanessa", last_name: "Lopez", role: "employee", status: "active", default_hourly_rate: 13, is_full_time: false, department: "Front of House", position: "Cashier", email: "vanessa@joespizza.com", hire_date: "2023-05-01" },
  { first_name: "Jake", last_name: "Ferrara", role: "employee", status: "active", default_hourly_rate: 13, is_full_time: false, department: "Front of House", position: "Cashier", email: "jake@joespizza.com", hire_date: "2024-02-01" },
  { first_name: "Bri", last_name: "Nguyen", role: "employee", status: "active", default_hourly_rate: 13, is_full_time: false, department: "Front of House", position: "Delivery Driver", email: "bri@joespizza.com", hire_date: "2023-09-15" },
  { first_name: "Tom", last_name: "Sanchez", role: "employee", status: "active", default_hourly_rate: 13, is_full_time: false, department: "Front of House", position: "Delivery Driver", email: "tom@joespizza.com", hire_date: "2023-11-01" },
  // Kitchen
  { first_name: "Anthony", last_name: "Greco", role: "employee", status: "active", default_hourly_rate: 18, is_full_time: true, department: "Kitchen", position: "Pizza Chef", email: "anthony@joespizza.com", hire_date: "2019-09-01" },
  { first_name: "Luis", last_name: "Morales", role: "employee", status: "active", default_hourly_rate: 17, is_full_time: true, department: "Kitchen", position: "Pizza Chef", email: "luis@joespizza.com", hire_date: "2020-06-01" },
  { first_name: "Keisha", last_name: "James", role: "employee", status: "active", default_hourly_rate: 16, is_full_time: false, department: "Kitchen", position: "Line Cook", email: "keisha@joespizza.com", hire_date: "2021-08-15" },
  { first_name: "Darnell", last_name: "Brown", role: "employee", status: "active", default_hourly_rate: 15, is_full_time: false, department: "Kitchen", position: "Prep Cook", email: "darnell@joespizza.com", hire_date: "2022-03-01" },
  { first_name: "Sofia", last_name: "Reyes", role: "employee", status: "active", default_hourly_rate: 15, is_full_time: false, department: "Kitchen", position: "Prep Cook", email: "sofia@joespizza.com", hire_date: "2023-07-01" },
  { first_name: "Nate", last_name: "Pinto", role: "employee", status: "active", default_hourly_rate: 14, is_full_time: false, department: "Kitchen", position: "Dishwasher", email: "nate@joespizza.com", hire_date: "2024-01-15" },
  // Part-time / seasonal
  { first_name: "Chloe", last_name: "Kim", role: "employee", status: "active", default_hourly_rate: 13, is_full_time: false, department: "Front of House", position: "Cashier", hire_date: "2024-04-01" },
  { first_name: "Marcus", last_name: "Fields", role: "employee", status: "active", default_hourly_rate: 13, is_full_time: false, department: "Front of House", position: "Delivery Driver", hire_date: "2024-03-15" },
  { first_name: "Paige", last_name: "Sullivan", role: "employee", status: "active", default_hourly_rate: 16, is_full_time: false, department: "Kitchen", position: "Line Cook", hire_date: "2023-12-01" },
  { first_name: "Devon", last_name: "Carter", role: "employee", status: "on_leave", default_hourly_rate: 14, is_full_time: false, department: "Front of House", position: "Server", hire_date: "2023-02-01" },
  { first_name: "Rachel", last_name: "Bloom", role: "employee", status: "active", default_hourly_rate: 13, is_full_time: false, department: "Front of House", position: "Cashier", hire_date: "2024-05-01" },
];

// ─── SCHEDULES ────────────────────────────────────────────────────────────────
export const DEMO_SCHEDULES = [
  // Monday
  { employee_name: "Angela Rossi", position_name: "General Manager", date: wd(0), start_time: "10:00", end_time: "18:00", hourly_rate: 26, hours_scheduled: 8, labor_cost: 208, status: "published", week_start: weekStart },
  { employee_name: "Marco DiLuca", position_name: "Kitchen Manager", date: wd(0), start_time: "09:00", end_time: "17:00", hourly_rate: 22, hours_scheduled: 8, labor_cost: 176, status: "published", week_start: weekStart },
  { employee_name: "Anthony Greco", position_name: "Pizza Chef", date: wd(0), start_time: "10:00", end_time: "20:00", hourly_rate: 18, hours_scheduled: 10, labor_cost: 180, status: "published", week_start: weekStart },
  { employee_name: "Mike Caruso", position_name: "Server", date: wd(0), start_time: "11:00", end_time: "19:00", hourly_rate: 14, hours_scheduled: 8, labor_cost: 112, status: "published", week_start: weekStart },
  { employee_name: "Vanessa Lopez", position_name: "Cashier", date: wd(0), start_time: "11:00", end_time: "19:00", hourly_rate: 13, hours_scheduled: 8, labor_cost: 104, status: "published", week_start: weekStart },
  { employee_name: "Darnell Brown", position_name: "Prep Cook", date: wd(0), start_time: "08:00", end_time: "16:00", hourly_rate: 15, hours_scheduled: 8, labor_cost: 120, status: "published", week_start: weekStart },
  { employee_name: "Bri Nguyen", position_name: "Delivery Driver", date: wd(0), start_time: "16:00", end_time: "22:00", hourly_rate: 13, hours_scheduled: 6, labor_cost: 78, status: "published", week_start: weekStart },
  // Tuesday
  { employee_name: "Tiffany Brooks", position_name: "Shift Lead", date: wd(1), start_time: "12:00", end_time: "20:00", hourly_rate: 20, hours_scheduled: 8, labor_cost: 160, status: "published", week_start: weekStart },
  { employee_name: "Luis Morales", position_name: "Pizza Chef", date: wd(1), start_time: "11:00", end_time: "21:00", hourly_rate: 17, hours_scheduled: 10, labor_cost: 170, status: "published", week_start: weekStart },
  { employee_name: "Keisha James", position_name: "Line Cook", date: wd(1), start_time: "12:00", end_time: "20:00", hourly_rate: 16, hours_scheduled: 8, labor_cost: 128, status: "published", week_start: weekStart },
  { employee_name: "Destiny Washington", position_name: "Server", date: wd(1), start_time: "11:00", end_time: "21:00", hourly_rate: 14, hours_scheduled: 10, labor_cost: 140, status: "published", week_start: weekStart },
  { employee_name: "Jake Ferrara", position_name: "Cashier", date: wd(1), start_time: "11:00", end_time: "19:00", hourly_rate: 13, hours_scheduled: 8, labor_cost: 104, status: "published", week_start: weekStart },
  { employee_name: "Tom Sanchez", position_name: "Delivery Driver", date: wd(1), start_time: "16:00", end_time: "22:00", hourly_rate: 13, hours_scheduled: 6, labor_cost: 78, status: "published", week_start: weekStart },
  // Wednesday
  { employee_name: "Marco DiLuca", position_name: "Kitchen Manager", date: wd(2), start_time: "10:00", end_time: "18:00", hourly_rate: 22, hours_scheduled: 8, labor_cost: 176, status: "published", week_start: weekStart },
  { employee_name: "Anthony Greco", position_name: "Pizza Chef", date: wd(2), start_time: "10:00", end_time: "21:00", hourly_rate: 18, hours_scheduled: 11, labor_cost: 198, status: "published", week_start: weekStart },
  { employee_name: "Sofia Reyes", position_name: "Prep Cook", date: wd(2), start_time: "08:00", end_time: "16:00", hourly_rate: 15, hours_scheduled: 8, labor_cost: 120, status: "published", week_start: weekStart },
  { employee_name: "Ryan Kowalski", position_name: "Server", date: wd(2), start_time: "11:00", end_time: "21:00", hourly_rate: 14, hours_scheduled: 10, labor_cost: 140, status: "published", week_start: weekStart },
  { employee_name: "Chloe Kim", position_name: "Cashier", date: wd(2), start_time: "12:00", end_time: "19:00", hourly_rate: 13, hours_scheduled: 7, labor_cost: 91, status: "published", week_start: weekStart },
  { employee_name: "Marcus Fields", position_name: "Delivery Driver", date: wd(2), start_time: "17:00", end_time: "22:00", hourly_rate: 13, hours_scheduled: 5, labor_cost: 65, status: "published", week_start: weekStart },
  // Thursday
  { employee_name: "Angela Rossi", position_name: "General Manager", date: wd(3), start_time: "12:00", end_time: "21:00", hourly_rate: 26, hours_scheduled: 9, labor_cost: 234, status: "published", week_start: weekStart },
  { employee_name: "Luis Morales", position_name: "Pizza Chef", date: wd(3), start_time: "12:00", end_time: "22:00", hourly_rate: 17, hours_scheduled: 10, labor_cost: 170, status: "published", week_start: weekStart },
  { employee_name: "Paige Sullivan", position_name: "Line Cook", date: wd(3), start_time: "14:00", end_time: "22:00", hourly_rate: 16, hours_scheduled: 8, labor_cost: 128, status: "published", week_start: weekStart },
  { employee_name: "Mike Caruso", position_name: "Server", date: wd(3), start_time: "16:00", end_time: "23:00", hourly_rate: 14, hours_scheduled: 7, labor_cost: 98, status: "published", week_start: weekStart },
  { employee_name: "Destiny Washington", position_name: "Server", date: wd(3), start_time: "16:00", end_time: "23:00", hourly_rate: 14, hours_scheduled: 7, labor_cost: 98, status: "published", week_start: weekStart },
  { employee_name: "Bri Nguyen", position_name: "Delivery Driver", date: wd(3), start_time: "16:00", end_time: "23:00", hourly_rate: 13, hours_scheduled: 7, labor_cost: 91, status: "published", week_start: weekStart },
  { employee_name: "Tom Sanchez", position_name: "Delivery Driver", date: wd(3), start_time: "17:00", end_time: "23:00", hourly_rate: 13, hours_scheduled: 6, labor_cost: 78, status: "published", week_start: weekStart },
  // Friday (peak)
  { employee_name: "Angela Rossi", position_name: "General Manager", date: wd(4), start_time: "13:00", end_time: "23:00", hourly_rate: 26, hours_scheduled: 10, labor_cost: 260, status: "published", week_start: weekStart },
  { employee_name: "Marco DiLuca", position_name: "Kitchen Manager", date: wd(4), start_time: "13:00", end_time: "23:00", hourly_rate: 22, hours_scheduled: 10, labor_cost: 220, status: "published", week_start: weekStart },
  { employee_name: "Anthony Greco", position_name: "Pizza Chef", date: wd(4), start_time: "14:00", end_time: "23:00", hourly_rate: 18, hours_scheduled: 9, labor_cost: 162, status: "published", week_start: weekStart },
  { employee_name: "Luis Morales", position_name: "Pizza Chef", date: wd(4), start_time: "14:00", end_time: "23:00", hourly_rate: 17, hours_scheduled: 9, labor_cost: 153, status: "published", week_start: weekStart },
  { employee_name: "Keisha James", position_name: "Line Cook", date: wd(4), start_time: "15:00", end_time: "23:00", hourly_rate: 16, hours_scheduled: 8, labor_cost: 128, status: "published", week_start: weekStart },
  { employee_name: "Paige Sullivan", position_name: "Line Cook", date: wd(4), start_time: "15:00", end_time: "23:00", hourly_rate: 16, hours_scheduled: 8, labor_cost: 128, status: "published", week_start: weekStart },
  { employee_name: "Darnell Brown", position_name: "Prep Cook", date: wd(4), start_time: "10:00", end_time: "18:00", hourly_rate: 15, hours_scheduled: 8, labor_cost: 120, status: "published", week_start: weekStart },
  { employee_name: "Mike Caruso", position_name: "Server", date: wd(4), start_time: "16:00", end_time: "23:00", hourly_rate: 14, hours_scheduled: 7, labor_cost: 98, status: "published", week_start: weekStart },
  { employee_name: "Ryan Kowalski", position_name: "Server", date: wd(4), start_time: "16:00", end_time: "23:00", hourly_rate: 14, hours_scheduled: 7, labor_cost: 98, status: "published", week_start: weekStart },
  { employee_name: "Destiny Washington", position_name: "Server", date: wd(4), start_time: "16:00", end_time: "23:00", hourly_rate: 14, hours_scheduled: 7, labor_cost: 98, status: "published", week_start: weekStart },
  { employee_name: "Tiffany Brooks", position_name: "Shift Lead", date: wd(4), start_time: "16:00", end_time: "23:00", hourly_rate: 20, hours_scheduled: 7, labor_cost: 140, status: "published", week_start: weekStart },
  { employee_name: "Vanessa Lopez", position_name: "Cashier", date: wd(4), start_time: "16:00", end_time: "23:00", hourly_rate: 13, hours_scheduled: 7, labor_cost: 91, status: "published", week_start: weekStart },
  { employee_name: "Jake Ferrara", position_name: "Cashier", date: wd(4), start_time: "16:00", end_time: "22:00", hourly_rate: 13, hours_scheduled: 6, labor_cost: 78, status: "published", week_start: weekStart },
  { employee_name: "Bri Nguyen", position_name: "Delivery Driver", date: wd(4), start_time: "16:00", end_time: "23:00", hourly_rate: 13, hours_scheduled: 7, labor_cost: 91, status: "published", week_start: weekStart },
  { employee_name: "Tom Sanchez", position_name: "Delivery Driver", date: wd(4), start_time: "16:00", end_time: "23:00", hourly_rate: 13, hours_scheduled: 7, labor_cost: 91, status: "published", week_start: weekStart },
  { employee_name: "Marcus Fields", position_name: "Delivery Driver", date: wd(4), start_time: "17:00", end_time: "23:00", hourly_rate: 13, hours_scheduled: 6, labor_cost: 78, status: "published", week_start: weekStart },
  { employee_name: "Nate Pinto", position_name: "Dishwasher", date: wd(4), start_time: "16:00", end_time: "23:00", hourly_rate: 14, hours_scheduled: 7, labor_cost: 98, status: "published", week_start: weekStart },
  // Saturday (peak)
  { employee_name: "Angela Rossi", position_name: "General Manager", date: wd(5), start_time: "13:00", end_time: "23:00", hourly_rate: 26, hours_scheduled: 10, labor_cost: 260, status: "published", week_start: weekStart },
  { employee_name: "Anthony Greco", position_name: "Pizza Chef", date: wd(5), start_time: "13:00", end_time: "23:00", hourly_rate: 18, hours_scheduled: 10, labor_cost: 180, status: "published", week_start: weekStart },
  { employee_name: "Luis Morales", position_name: "Pizza Chef", date: wd(5), start_time: "13:00", end_time: "23:00", hourly_rate: 17, hours_scheduled: 10, labor_cost: 170, status: "published", week_start: weekStart },
  { employee_name: "Marco DiLuca", position_name: "Kitchen Manager", date: wd(5), start_time: "14:00", end_time: "23:00", hourly_rate: 22, hours_scheduled: 9, labor_cost: 198, status: "published", week_start: weekStart },
  { employee_name: "Keisha James", position_name: "Line Cook", date: wd(5), start_time: "14:00", end_time: "23:00", hourly_rate: 16, hours_scheduled: 9, labor_cost: 144, status: "published", week_start: weekStart },
  { employee_name: "Mike Caruso", position_name: "Server", date: wd(5), start_time: "16:00", end_time: "23:00", hourly_rate: 14, hours_scheduled: 7, labor_cost: 98, status: "published", week_start: weekStart },
  { employee_name: "Ryan Kowalski", position_name: "Server", date: wd(5), start_time: "16:00", end_time: "23:00", hourly_rate: 14, hours_scheduled: 7, labor_cost: 98, status: "published", week_start: weekStart },
  { employee_name: "Vanessa Lopez", position_name: "Cashier", date: wd(5), start_time: "16:00", end_time: "23:00", hourly_rate: 13, hours_scheduled: 7, labor_cost: 91, status: "published", week_start: weekStart },
  { employee_name: "Bri Nguyen", position_name: "Delivery Driver", date: wd(5), start_time: "15:00", end_time: "23:00", hourly_rate: 13, hours_scheduled: 8, labor_cost: 104, status: "published", week_start: weekStart },
  { employee_name: "Tom Sanchez", position_name: "Delivery Driver", date: wd(5), start_time: "15:00", end_time: "23:00", hourly_rate: 13, hours_scheduled: 8, labor_cost: 104, status: "published", week_start: weekStart },
  { employee_name: "Marcus Fields", position_name: "Delivery Driver", date: wd(5), start_time: "16:00", end_time: "23:00", hourly_rate: 13, hours_scheduled: 7, labor_cost: 91, status: "published", week_start: weekStart },
  { employee_name: "Nate Pinto", position_name: "Dishwasher", date: wd(5), start_time: "15:00", end_time: "23:00", hourly_rate: 14, hours_scheduled: 8, labor_cost: 112, status: "published", week_start: weekStart },
  { employee_name: "Chloe Kim", position_name: "Cashier", date: wd(5), start_time: "15:00", end_time: "22:00", hourly_rate: 13, hours_scheduled: 7, labor_cost: 91, status: "published", week_start: weekStart },
  // Sunday
  { employee_name: "Tiffany Brooks", position_name: "Shift Lead", date: wd(6), start_time: "12:00", end_time: "20:00", hourly_rate: 20, hours_scheduled: 8, labor_cost: 160, status: "published", week_start: weekStart },
  { employee_name: "Anthony Greco", position_name: "Pizza Chef", date: wd(6), start_time: "11:00", end_time: "20:00", hourly_rate: 18, hours_scheduled: 9, labor_cost: 162, status: "published", week_start: weekStart },
  { employee_name: "Sofia Reyes", position_name: "Prep Cook", date: wd(6), start_time: "09:00", end_time: "17:00", hourly_rate: 15, hours_scheduled: 8, labor_cost: 120, status: "published", week_start: weekStart },
  { employee_name: "Destiny Washington", position_name: "Server", date: wd(6), start_time: "11:00", end_time: "19:00", hourly_rate: 14, hours_scheduled: 8, labor_cost: 112, status: "published", week_start: weekStart },
  { employee_name: "Rachel Bloom", position_name: "Cashier", date: wd(6), start_time: "11:00", end_time: "19:00", hourly_rate: 13, hours_scheduled: 8, labor_cost: 104, status: "published", week_start: weekStart },
  { employee_name: "Bri Nguyen", position_name: "Delivery Driver", date: wd(6), start_time: "12:00", end_time: "20:00", hourly_rate: 13, hours_scheduled: 8, labor_cost: 104, status: "published", week_start: weekStart },
];

// ─── SALES (last 30 days) ─────────────────────────────────────────────────────
const salesBase = [
  // Last 4 weeks — Mon–Sun pattern for a pizza shop
  // Week -4
  [3100, 2900, 3200, 4100, 6800, 7400, 4800],
  // Week -3
  [3000, 3100, 3400, 4200, 7100, 7800, 5100],
  // Week -2
  [3200, 3000, 3500, 4300, 6900, 7600, 5000],
  // Week -1 (current week so far)
  [3400, 3300, 3600, 4500, 7200, 0, 0],
];

export const DEMO_DAILY_SALES = salesBase.flatMap((week, wi) =>
  week.map((total, di) => {
    if (total === 0) return null;
    const date = format(addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), -(4 - wi) * 7 + di), "yyyy-MM-dd");
    return {
      venue_name: "Joe's Pizza",
      date,
      week_start: format(startOfWeek(new Date(date), { weekStartsOn: 1 }), "yyyy-MM-dd"),
      total_sales: total,
      food_sales: Math.round(total * 0.72),
      beverage_sales: Math.round(total * 0.18),
      other_sales: Math.round(total * 0.10),
      covers: Math.round(total / 22),
      avg_check: 22,
      source: "manual",
      notes: "",
    };
  }).filter(Boolean)
);

// ─── INGREDIENTS / INVENTORY ──────────────────────────────────────────────────
export const DEMO_INGREDIENTS = [
  { name: "Pizza Flour (00)", category: "Grains & Pasta", quantity: 85, unit: "lb", cost_per_unit: 0.85, low_stock_threshold: 20, in_stock: true, supplier: "Napoli Imports" },
  { name: "San Marzano Crushed Tomatoes", category: "Canned Goods", quantity: 42, unit: "cans", cost_per_unit: 3.20, low_stock_threshold: 12, in_stock: true, supplier: "Napoli Imports" },
  { name: "Fresh Mozzarella", category: "Dairy", quantity: 28, unit: "lb", cost_per_unit: 7.50, low_stock_threshold: 10, in_stock: true, supplier: "DiSalvo Dairy" },
  { name: "Shredded Mozzarella (80/20)", category: "Dairy", quantity: 52, unit: "lb", cost_per_unit: 5.80, low_stock_threshold: 15, in_stock: true, supplier: "DiSalvo Dairy" },
  { name: "Pepperoni (sliced)", category: "Meat & Poultry", quantity: 18, unit: "lb", cost_per_unit: 6.20, low_stock_threshold: 10, in_stock: true, supplier: "Valley Meats" },
  { name: "Italian Sausage (bulk)", category: "Meat & Poultry", quantity: 14, unit: "lb", cost_per_unit: 5.50, low_stock_threshold: 8, in_stock: true, supplier: "Valley Meats" },
  { name: "Chicken Breast", category: "Meat & Poultry", quantity: 9, unit: "lb", cost_per_unit: 4.20, low_stock_threshold: 8, in_stock: true, supplier: "Valley Meats" },
  { name: "Extra Virgin Olive Oil", category: "Oils & Vinegars", quantity: 6, unit: "L", cost_per_unit: 12.00, low_stock_threshold: 3, in_stock: true, supplier: "Napoli Imports" },
  { name: "Fresh Basil", category: "Produce", quantity: 1.8, unit: "lb", cost_per_unit: 8.00, low_stock_threshold: 1, in_stock: true, supplier: "Local Farm Co." },
  { name: "Garlic (fresh)", category: "Produce", quantity: 4, unit: "lb", cost_per_unit: 2.50, low_stock_threshold: 2, in_stock: true, supplier: "Local Farm Co." },
  { name: "Roma Tomatoes", category: "Produce", quantity: 22, unit: "lb", cost_per_unit: 1.80, low_stock_threshold: 8, in_stock: true, supplier: "Local Farm Co." },
  { name: "Green Bell Peppers", category: "Produce", quantity: 12, unit: "lb", cost_per_unit: 1.60, low_stock_threshold: 5, in_stock: true, supplier: "Local Farm Co." },
  { name: "Black Olives (sliced)", category: "Canned Goods", quantity: 8, unit: "cans", cost_per_unit: 2.80, low_stock_threshold: 4, in_stock: true, supplier: "Restaurant Depot" },
  { name: "Mushrooms (sliced)", category: "Produce", quantity: 6, unit: "lb", cost_per_unit: 3.20, low_stock_threshold: 4, in_stock: true, supplier: "Local Farm Co." },
  { name: "Parmesan (grated)", category: "Dairy", quantity: 7, unit: "lb", cost_per_unit: 9.00, low_stock_threshold: 3, in_stock: true, supplier: "DiSalvo Dairy" },
  // Low stock items (for alerts)
  { name: "Pizza Boxes (14-inch)", category: "Other", quantity: 45, unit: "pieces", cost_per_unit: 0.65, low_stock_threshold: 100, in_stock: true, supplier: "PackRight" },
  { name: "Anchovy Fillets", category: "Seafood", quantity: 2, unit: "cans", cost_per_unit: 4.50, low_stock_threshold: 4, in_stock: false, supplier: "Napoli Imports" },
  { name: "Prosciutto", category: "Meat & Poultry", quantity: 1.2, unit: "lb", cost_per_unit: 22.00, low_stock_threshold: 3, in_stock: false, supplier: "Napoli Imports" },
  { name: "Spinach (baby)", category: "Produce", quantity: 1, unit: "lb", cost_per_unit: 4.50, low_stock_threshold: 3, in_stock: false, supplier: "Local Farm Co." },
  { name: "Roasted Red Peppers", category: "Canned Goods", quantity: 3, unit: "jars", cost_per_unit: 5.20, low_stock_threshold: 4, in_stock: true, supplier: "Restaurant Depot" },
];

// ─── LABOR TARGET ─────────────────────────────────────────────────────────────
export const DEMO_LABOR_TARGET = {
  location_name: "Joe's Pizza",
  period_type: "weekly",
  week_start: weekStart,
  target_labor_pct: 27,
  max_labor_pct: 31,
  target_labor_dollars: 3200,
  notes: "Target 27% labor. Friday & Saturday allow up to 31% given volume.",
};

// ─── SOPs ─────────────────────────────────────────────────────────────────────
export const DEMO_SOPS = [
  {
    title: "Opening Procedures",
    code: "OPS-001",
    department_name: "All",
    category: "opening",
    status: "active",
    version: 4,
    requires_acknowledgement: true,
    estimated_minutes: 30,
    content: `# Joe's Pizza — Opening Procedures\n\n## Overview\nThis SOP covers the full opening sequence for Joe's Pizza.\n\n## 60 Minutes Before Open\n1. Disarm alarm and unlock all doors\n2. Turn on all kitchen equipment: oven preheat to 550°F, fryers on\n3. Start dough proofing (check par sheet for quantity)\n4. Stock all service stations: napkins, plates, utensils\n5. Count cash drawer — confirm starting amount ($300)\n6. Turn on POS system and confirm menu pricing is current\n7. Check online ordering platforms are active (DoorDash, Uber Eats, Slice)\n\n## 30 Minutes Before Open\n- Line check: all toppings fresh, labeled, and at correct temp\n- Walk-in and prep area inspection\n- Staff check-in: confirm all scheduled positions are filled\n- Review any special orders or catering for the day\n\n## Opening Time\n- Unlock front door\n- Turn on OPEN sign\n- Enable online ordering on all platforms`,
    tags: ["opening", "daily", "all-staff"],
    review_interval_days: 90,
  },
  {
    title: "Pizza Dough Production",
    code: "PROD-002",
    department_name: "Kitchen",
    category: "production",
    status: "active",
    version: 6,
    requires_acknowledgement: true,
    estimated_minutes: 45,
    content: `# Pizza Dough Production SOP\n\n## Ingredients (per 10 dough balls)\n- 1000g 00 flour\n- 650ml water (room temp)\n- 7g active dry yeast\n- 20g salt\n- 15ml olive oil\n\n## Process\n1. Dissolve yeast in 100ml warm water (105°F) — let bloom 5 min\n2. Combine flour and salt in mixer\n3. Add water + yeast mixture, mix on low 3 min\n4. Add olive oil, mix on medium 8 min until smooth windowpane\n5. Divide into 250g portions, shape into balls\n6. Oil dough balls, place in covered hotel pan\n7. Proof 24–48 hours in walk-in at 38°F\n\n## Quality Standards\n- Dough should be elastic, not sticky\n- Properly proofed dough springs back slowly when poked\n- Discard any dough older than 48 hours\n\n## Daily Par\n- Mon–Thu: 60 dough balls\n- Fri: 120 dough balls\n- Sat: 140 dough balls\n- Sun: 80 dough balls`,
    tags: ["kitchen", "production", "daily"],
    review_interval_days: 60,
  },
  {
    title: "Food Safety & Temperature Log",
    code: "FS-003",
    department_name: "Kitchen",
    category: "food_safety",
    status: "active",
    version: 2,
    requires_acknowledgement: true,
    requires_quiz: true,
    estimated_minutes: 20,
    content: `# Food Safety & Temperature Log SOP\n\n## Required Temperature Checks\nAll temperature logs must be completed twice daily: at opening (10am) and mid-service (5pm).\n\n## Critical Control Points\n| Item | Min Temp | Max Temp |\n|------|----------|----------|\n| Walk-in Cooler | — | 38°F |\n| Freezer | — | 0°F |\n| Pizza Oven | 500°F | 600°F |\n| Hot Holding | 140°F | — |\n| Cold Toppings | — | 41°F |\n\n## Corrective Actions\n- Walk-in above 41°F: Move product to secondary cooler, call repair immediately\n- Oven not reaching 500°F: Do not use for pizza; contact service\n- Hot holding below 140°F: Reheat or discard\n\n## Record Keeping\n- All temp logs saved in MAX OS for 90 days\n- Health inspector may request logs during inspections`,
    tags: ["food_safety", "compliance", "temperatures"],
    review_interval_days: 180,
  },
  {
    title: "Delivery Driver Safety & Procedures",
    code: "DEL-004",
    department_name: "Delivery",
    category: "operations",
    status: "active",
    version: 3,
    requires_acknowledgement: true,
    estimated_minutes: 15,
    content: `# Delivery Driver SOP\n\n## Before Every Delivery\n1. Confirm address and special instructions in POS\n2. Double-check order accuracy with kitchen\n3. Use insulated bag for all hot items\n4. Log delivery start time in POS\n\n## Safe Practices\n- Never exceed speed limits — no order is worth a ticket or accident\n- Use GPS — do not drive and look at phone simultaneously\n- If you feel unsafe at a location, return with the order and notify manager\n- Never carry more than $50 cash on delivery runs\n\n## Returns & Issues\n- Wrong address: call customer, then manager if no answer\n- Refused order: return to store, notify manager immediately\n- Accident: call 911 first, then manager, then document incident\n\n## End of Shift\n- Return all bags and equipment to store\n- Submit all delivery cash to manager\n- Log total mileage in delivery sheet`,
    tags: ["delivery", "safety", "operations"],
    review_interval_days: 90,
  },
  {
    title: "Guest Complaint Resolution",
    code: "SVC-005",
    department_name: "Front of House",
    category: "service",
    status: "active",
    version: 2,
    requires_acknowledgement: true,
    estimated_minutes: 15,
    content: `# Guest Complaint Resolution\n\n## The LAST Framework\n**L — Listen**: Let them finish. Do not interrupt.\n**A — Apologize**: Sincerely, without excuses.\n**S — Solve**: Take real action — remake, refund, or comp.\n**T — Thank**: Thank them for giving us a chance to make it right.\n\n## Phone Complaints (Delivery Orders)\n- Always start with "I'm so sorry about that — let me make it right"\n- Offer to remake the order for next-day pickup, or full refund\n- Never argue about fault — just fix it\n- Document in MAX Manager Log\n\n## In-Person Issues\n- Wrong order: apologize and remake immediately\n- Quality issue: offer remake or remove from bill\n- Long wait: offer garlic knots comp while they wait\n\n## Online Review Response\n- Respond to every 1-star review within 24 hours\n- Acknowledge the issue, apologize, invite them back\n- Never make excuses in public responses`,
    tags: ["service", "complaints", "foh"],
    review_interval_days: 180,
  },
  {
    title: "Closing Procedures",
    code: "OPS-006",
    department_name: "All",
    category: "closing",
    status: "active",
    version: 5,
    requires_acknowledgement: true,
    estimated_minutes: 45,
    content: `# Joe's Pizza — Closing Procedures\n\n## Kitchen Close\n1. Final ticket processed — kitchen clear\n2. Label, date, and wrap all remaining toppings and dough\n3. FIFO rotate all walk-in items\n4. Scrub and sanitize all prep surfaces (200 ppm chlorine)\n5. Degrease pizza oven interior and stone\n6. Clean and cover all equipment\n7. Mop floors — front to back\n8. Empty all trash and replace liners\n9. Verify walk-in temps (≤38°F cooler, ≤0°F freezer)\n10. Turn off all equipment, check all gas valves off\n\n## FOH Close\n1. Count register — record in closing report\n2. Deposit excess cash per safe procedure\n3. Wipe all tables and chairs\n4. Restock napkins, condiments, and to-go supplies\n5. Clean and sanitize beverage station\n6. Sweep and mop dining room\n7. Lock front door and windows\n\n## Final Lock-Up\n- Kitchen manager walks entire facility\n- Confirm all doors locked\n- Set alarm (code: entered by manager on duty)\n- Log close time in MAX Manager Log`,
    tags: ["closing", "daily", "all-staff"],
    review_interval_days: 90,
  },
];

// ─── TRAINING LESSONS ─────────────────────────────────────────────────────────
export const DEMO_TRAINING = [
  {
    title: "Welcome to Joe's Pizza",
    category: "orientation",
    duration_minutes: 10,
    is_published: true,
    content: `# Welcome to the Family\n\nJoe's Pizza has been serving the neighborhood since 2018. We've grown from a 5-person operation to a 22-person team because of one thing: we care about every pizza we make and every guest we serve.\n\n## Our Culture\n- **Pride**: We make everything from scratch. No shortcuts.\n- **Speed**: A pizza should be ready in 15 minutes, not 30.\n- **Cleanliness**: If you have time to lean, you have time to clean.\n- **Family**: We treat every coworker like family and every guest like a neighbor.\n\n## Your First Week\n- Day 1: Orientation, facility tour, meet the team\n- Days 2–3: Shadow a senior team member\n- Day 4–5: Work your first independent shifts\n- Day 14: 2-week check-in with Angela or Joe\n\n## House Rules\n1. Show up 5 minutes early — not on time, early\n2. No phones on the floor during service\n3. Always greet guests when they walk in\n4. If you see trash, pick it up`,
  },
  {
    title: "Pizza Making Fundamentals",
    category: "operations",
    duration_minutes: 25,
    is_published: true,
    content: `# The Art of the Pizza\n\n## Dough Handling\n- Always handle dough at room temp (pull from walk-in 30 min before use)\n- Stretch by hand — never use a rolling pin on Neapolitan style\n- Target 14" round for standard pizza, 10" for personal\n- Dough should be thin in center, raised crust at edge\n\n## Sauce Application\n- Use 3 oz sauce for 14" pizza\n- Spread in circular motion leaving 1" border\n- Our sauce is already seasoned — do NOT add extra salt\n\n## Cheese & Toppings\n- Fresh mozz: 4 oz torn pieces evenly distributed\n- Shredded mozz: 5 oz for regular topping coverage\n- Always put cheese UNDER protein toppings (they melt better)\n- Vegetables go on top of cheese\n\n## Oven Procedure\n- Oven temp: 550°F — never below 500°F\n- Cook time: 7–9 minutes depending on thickness\n- Use turning peel at 4 minutes for even bake\n- Done when crust is golden brown and cheese is bubbling`,
  },
  {
    title: "POS & Ordering System",
    category: "operations",
    duration_minutes: 20,
    is_published: true,
    content: `# POS Training — Toast\n\n## Taking a Counter Order\n1. Greet guest: "Welcome to Joe's, what can I get you today?"\n2. Select order type: Dine-In / Carry-Out / Delivery\n3. Enter items — use modifier buttons for custom requests\n4. Always confirm allergens ("Any food allergies I should know about?")\n5. Read back order before confirming\n6. Collect payment\n7. Give order number / name and estimated time\n\n## Phone Orders\n1. Answer by 3rd ring: "Joe's Pizza, this is [name], how can I help you?"\n2. Get name and phone number first\n3. Confirm address for delivery (verify with Google Maps)\n4. Read order back before hanging up\n5. Quote accurate time: carry-out 15 min, delivery 35–45 min\n\n## Online Order Management\n- Check tablet every 5 minutes during peak hours\n- Accept all orders within 2 minutes\n- If an item is 86'd, update all platforms immediately\n\n## No Sales / Comps\n- Never issue comps without manager approval\n- Manager PIN required for all voids and refunds`,
  },
  {
    title: "Food Safety for Pizza Shops",
    category: "compliance",
    duration_minutes: 20,
    is_published: true,
    content: `# Food Safety 101\n\n## Temperature Danger Zone\nBacteria thrive between **40°F – 140°F**. Never leave food in this range over 2 hours.\n\n## Handwashing\n- Before handling any food\n- After handling raw meat\n- After using restroom\n- After touching face, hair, or phone\n- After handling money\n\n## Pizza-Specific Hazards\n- **Raw dough**: Contains raw flour (can carry E. coli) — always fully cook\n- **Cheese**: Keep below 41°F at all times\n- **Cooked pizza**: Must be held at 140°F+ in warming cabinet\n- **Walk-in**: Check temps at opening and 5pm — log in MAX\n\n## Allergen Protocol\n- Know our Big 8 allergens: milk, eggs, wheat, shellfish, fish, peanuts, tree nuts, soy\n- All our dough contains wheat\n- Tell guests about dairy in cheese and butter\n- Use clean tools for any allergen-free modifications`,
  },
  {
    title: "Delivery Driver Training",
    category: "operations",
    duration_minutes: 15,
    is_published: true,
    content: `# Delivery Excellence\n\n## The Delivery Standard\nA delivery should be at the door in under 40 minutes. We compete with DoorDash on speed — we have to be faster and friendlier.\n\n## Before You Leave\n- Confirm all items are in the bag (open the box and check!)\n- Napkins, red pepper, parmesan packets included\n- Receipt is in the bag\n- Confirm address with POS before leaving\n\n## At the Door\n- Smile and say "Hi, I've got your order from Joe's!"\n- Hand over bag carefully — don't tip it\n- If they paid online, just confirm their name\n- For cash: count back change explicitly\n\n## If Something Goes Wrong\n- Wrong address: call customer, if no answer call store\n- Bad weather: notify manager, take extra care\n- Accident or car trouble: call 911, then call Joe directly\n\n## Tips\n- Tips are yours — but declare them accurately\n- We track average tip rates — consistently low tips may indicate service issues`,
  },
  {
    title: "Closing Like a Pro",
    category: "operations",
    duration_minutes: 15,
    is_published: true,
    content: `# Closing the Right Way\n\n## Why Closing Matters\nA perfect close protects the next opening team. If closing is done right, the AM team walks in to a spotless kitchen, full supplies, and a clean register.\n\n## The Non-Negotiables\n- Walk-in temps logged before you leave\n- ALL food labeled with date and time\n- Oven turned off and surfaces wiped\n- Register counted and documented\n- Manager log submitted in MAX with shift summary\n\n## The 15-Minute Hustle\nAt last-call (30 min before close):\n1. Start breaking down stations\n2. Wrap remaining ingredients\n3. Begin mopping (back of house first)\n4. Count register while kitchen mops FOH\n\n## Handoff Notes\nEvery closing manager leaves a note in MAX for the opener. Include:\n- Any 86'd items\n- Equipment issues\n- Staffing callouts or performance notes\n- Walk-in temps at close`,
  },
];

// ─── CHECKLIST TEMPLATES ──────────────────────────────────────────────────────
export const DEMO_CHECKLISTS = [
  {
    name: "Opening Checklist",
    checklist_type: "opening",
    department: "All",
    frequency: "daily",
    shift: "AM",
    due_time: "10:30",
    is_active: true,
    items: [
      { id: "o1", title: "Disarm alarm and unlock doors", order: 1 },
      { id: "o2", title: "Turn on all equipment — preheat oven to 550°F", order: 2 },
      { id: "o3", title: "Check walk-in temps (log in MAX)", order: 3, requires_photo: true },
      { id: "o4", title: "Start dough proofing per par sheet", order: 4 },
      { id: "o5", title: "Count and verify cash drawer ($300)", order: 5 },
      { id: "o6", title: "Stock to-go supplies and dining area", order: 6 },
      { id: "o7", title: "Enable all online ordering platforms", order: 7 },
      { id: "o8", title: "Review specials and 86'd items with team", order: 8 },
      { id: "o9", title: "Line check — all toppings fresh and labeled", order: 9, requires_photo: true },
      { id: "o10", title: "Manager sign-off and open for business", order: 10 },
    ],
  },
  {
    name: "Closing Checklist",
    checklist_type: "closing",
    department: "All",
    frequency: "daily",
    shift: "PM",
    due_time: "23:45",
    is_active: true,
    items: [
      { id: "c1", title: "Last order processed and kitchen cleared", order: 1 },
      { id: "c2", title: "Label, date, and wrap all toppings", order: 2 },
      { id: "c3", title: "Verify walk-in cooler ≤38°F (log in MAX)", order: 3, requires_photo: true },
      { id: "c4", title: "Scrub and sanitize all prep surfaces", order: 4 },
      { id: "c5", title: "Degrease oven interior and stone", order: 5 },
      { id: "c6", title: "Mop entire kitchen floor", order: 6 },
      { id: "c7", title: "Empty all trash bins", order: 7 },
      { id: "c8", title: "Turn off all gas and equipment", order: 8 },
      { id: "c9", title: "Count register and log sales total", order: 9 },
      { id: "c10", title: "Submit manager log in MAX", order: 10 },
      { id: "c11", title: "Set alarm and lock up", order: 11 },
    ],
  },
  {
    name: "Line Check — Pre-Service",
    checklist_type: "line_check",
    department: "Kitchen",
    frequency: "daily",
    shift: "any",
    due_time: "11:00",
    is_active: true,
    items: [
      { id: "l1", title: "All proteins fresh and below 41°F", order: 1, requires_photo: true },
      { id: "l2", title: "All toppings labeled with prep date", order: 2 },
      { id: "l3", title: "Sauce tasted and correct consistency", order: 3 },
      { id: "l4", title: "Dough pulled from walk-in 30 min early", order: 4 },
      { id: "l5", title: "Cheese quantities adequate for expected volume", order: 5 },
      { id: "l6", title: "All equipment preheated and functional", order: 6 },
      { id: "l7", title: "Dishwasher running at 160°F+ sanitize temp", order: 7, requires_photo: true },
    ],
  },
  {
    name: "Delivery Driver Pre-Shift Checklist",
    checklist_type: "custom",
    department: "Delivery",
    frequency: "daily",
    shift: "any",
    due_time: "16:30",
    is_active: true,
    items: [
      { id: "d1", title: "Vehicle inspected — lights, brakes, tires OK", order: 1 },
      { id: "d2", title: "Delivery bags stocked and insulated", order: 2 },
      { id: "d3", title: "Phone charged (minimum 80%)", order: 3 },
      { id: "d4", title: "Google Maps updated and working", order: 4 },
      { id: "d5", title: "Driver reviewed delivery zones", order: 5 },
    ],
  },
];

// ─── MANAGER LOG ENTRIES ──────────────────────────────────────────────────────
export const DEMO_MANAGER_LOGS = [
  {
    date: today,
    shift: "AM",
    location_name: "Joe's Pizza",
    author_name: "Angela Rossi",
    category: "shift_notes",
    urgency: "normal",
    title: "Lunch service — solid volume",
    body: "Good lunch push today. 94 covers by 2pm. Anthony and Luis were on fire — no delays even at peak. Dough par was spot on. Vanessa handled a few phone orders solo for the first time, did great. No comps, zero complaints.",
    is_resolved: false,
  },
  {
    date: today,
    shift: "AM",
    location_name: "Joe's Pizza",
    author_name: "Marco DiLuca",
    category: "equipment",
    urgency: "high",
    title: "⚠️ Dishwasher not reaching sanitize temp",
    body: "Unit is cycling at 155°F — health code requires 160°F minimum. Running manual sanitize in 3-compartment as backup. Called AquaPro, they can come tomorrow 9am. Need manager approval for service call. This must be fixed before Friday rush.",
    requires_followup: true,
    followup_due_date: wd(1),
    is_resolved: false,
  },
  {
    date: yesterday,
    shift: "PM",
    location_name: "Joe's Pizza",
    author_name: "Tiffany Brooks",
    category: "sales",
    urgency: "normal",
    title: "Thursday Revenue — $4,482",
    body: "Total: $4,482. Covers: 203. Avg check: $22.08. Delivery was 44% of volume — DoorDash orders up 18% vs last Thursday. Pepperoni pizza still #1 seller. Chicken parm sub sell-through was low — may want to 86 until weekend.",
    total_sales: 4482,
    covers: 203,
    labor_pct: 26.8,
    is_resolved: false,
  },
  {
    date: yesterday,
    shift: "PM",
    location_name: "Joe's Pizza",
    author_name: "Angela Rossi",
    category: "staff_performance",
    urgency: "normal",
    title: "Ryan K. approaching 40 hours — flag for Joe",
    body: "Ryan is at 36.5 hours through Thursday. If he works his full Friday shift (7 hours), he hits 43.5 — that's $39 in overtime. Flagging for Joe. Suggest cutting Ryan's Friday by 2 hours or splitting with Marcus who needs hours.",
    is_resolved: false,
    requires_followup: true,
    followup_assigned_to: "Joe Martino",
    followup_due_date: today,
  },
  {
    date: twoDaysAgo,
    shift: "PM",
    location_name: "Joe's Pizza",
    author_name: "Tiffany Brooks",
    category: "guest_incident",
    urgency: "normal",
    title: "Wrong order delivered — handled",
    body: "Guest (Martinez order) called at 8:45pm. Received wrong pizza (mushroom instead of pepperoni). Apologized, sent correct order at no charge + refunded original. Total comp: $24.99. Guest was satisfied and posted a positive update on Yelp.",
    is_resolved: true,
    resolved_at: yesterday,
    resolved_by_name: "Tiffany Brooks",
  },
  {
    date: threeDaysAgo,
    shift: "PM",
    location_name: "Joe's Pizza",
    author_name: "Marco DiLuca",
    category: "general",
    urgency: "low",
    title: "Anchovy and prosciutto running low",
    body: "We're down to 2 cans anchovies and 1.2 lbs prosciutto. These are slow movers but specialty items — need a week lead time from Napoli Imports. Added to order guide. Joe to confirm if we want to reorder or let them run out and 86.",
    is_resolved: false,
    requires_followup: true,
    followup_due_date: today,
  },
];

// ─── WASTE LOGS ───────────────────────────────────────────────────────────────
export const DEMO_WASTE_LOGS = [
  { date: today, item_name: "Pizza Dough (over-proofed)", category: "Prepared Food", quantity: 6, unit: "pieces", unit_cost: 0.85, total_cost: 5.10, reason: "Over-Prep", logged_by: "Marco DiLuca", notes: "Over-proofed batch from yesterday" },
  { date: today, item_name: "Mushrooms", category: "Produce", quantity: 1.5, unit: "lb", unit_cost: 3.20, total_cost: 4.80, reason: "Spoilage", logged_by: "Sofia Reyes" },
  { date: yesterday, item_name: "Chicken Breast", category: "Meat & Poultry", quantity: 2, unit: "lb", unit_cost: 4.20, total_cost: 8.40, reason: "Expired", logged_by: "Marco DiLuca", notes: "Missed rotation — disposing" },
  { date: yesterday, item_name: "Fresh Basil", category: "Produce", quantity: 0.5, unit: "lb", unit_cost: 8.00, total_cost: 4.00, reason: "Spoilage", logged_by: "Darnell Brown" },
  { date: twoDaysAgo, item_name: "Shredded Mozzarella", category: "Dairy", quantity: 1, unit: "lb", unit_cost: 5.80, total_cost: 5.80, reason: "Dropped", logged_by: "Keisha James", notes: "Dropped full bag on floor during rush" },
  { date: twoDaysAgo, item_name: "San Marzano Tomatoes", category: "Canned Goods", quantity: 2, unit: "cans", unit_cost: 3.20, total_cost: 6.40, reason: "Expired", logged_by: "Marco DiLuca" },
];

// ─── ANNOUNCEMENTS ────────────────────────────────────────────────────────────
export const DEMO_ANNOUNCEMENTS = [
  {
    title: "🏆 Anthony Greco — Employee of the Month!",
    body: "Anthony has been with us since 2019 and is the backbone of our kitchen. He came in on his day off last Saturday when Luis called out and never complained. Please show him some love this week. He's getting a $200 bonus this paycheck!",
    is_pinned: true,
    audience: "all",
  },
  {
    title: "Friday & Saturday — FULL HOUSE. All hands on deck.",
    body: "We have 3 large catering orders PLUS a full dining room this Friday and Saturday. If you're not scheduled and want hours, see Angela. We need extra hands. Come ready to hustle.",
    is_pinned: true,
    audience: "all",
  },
  {
    title: "Dishwasher being serviced tomorrow AM",
    body: "AquaPro will be on-site at 9am to fix the dishwasher. Kitchen opens at 10am. Use 3-compartment sink with chlorine sanitizer for all dishes until it's cleared. Thank you for your patience.",
    is_pinned: false,
    audience: "all",
  },
  {
    title: "New item: Truffle Pizza launching this weekend!",
    body: "Joe's adding a truffle mushroom pizza this weekend as a special. $22. It's delicious — everyone should try a slice before service. The story: locally sourced truffle oil, cremini mushrooms, fresh mozz, parmesan, fresh thyme. Sell the story!",
    is_pinned: false,
    audience: "all",
  },
];