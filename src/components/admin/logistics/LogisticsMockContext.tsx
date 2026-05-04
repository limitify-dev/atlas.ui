"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type FacilityStatus = "Stable" | "Maintenance" | "Repair Needed" | "Inspection";
export type VehicleStatus = "Ready" | "Service Due" | "In Service";
export type ServiceStatus = "Stable" | "Watch" | "Critical";
export type ProcurementStage = "Draft" | "Approval" | "Sourcing" | "PO Issued" | "Delivered";

export type FacilityItem = {
  id: string;
  facility: string;
  status: FacilityStatus;
  ticket: string;
  due: string;
};

export type InventoryItem = {
  id: string;
  item: string;
  category: string;
  stock: number;
  threshold: number;
};

export type FleetItem = {
  id: string;
  unit: string;
  route: string;
  driver: string;
  status: VehicleStatus;
  fuelRequests: number;
};

export type SupportServiceItem = {
  id: string;
  service: string;
  uptime: number;
  owner: string;
  status: ServiceStatus;
  monthlyCost: number;
};

export type ProcurementItem = {
  id: string;
  item: string;
  vendor: string;
  amount: number;
  stage: ProcurementStage;
};

type LogisticsMockState = {
  facilities: FacilityItem[];
  inventory: InventoryItem[];
  fleet: FleetItem[];
  supportServices: SupportServiceItem[];
  procurement: ProcurementItem[];
  priorityQueue: string[];
  addFacilityTicket: (facility: string, due: string) => void;
  updateFacilityStatus: (id: string, status: FacilityStatus) => void;
  issueInventory: (id: string, qty: number) => void;
  restockInventory: (id: string, qty: number) => void;
  addInventoryItem: (item: Omit<InventoryItem, "id">) => void;
  updateVehicleStatus: (id: string, status: VehicleStatus) => void;
  addFuelRequest: (id: string) => void;
  updateSupportStatus: (id: string, status: ServiceStatus) => void;
  addProcurement: (item: Omit<ProcurementItem, "id">) => void;
  advanceProcurementStage: (id: string) => void;
  resolveQueueItem: (value: string) => void;
};

const LogisticsMockContext = createContext<LogisticsMockState | null>(null);

const nextStage: Record<ProcurementStage, ProcurementStage> = {
  Draft: "Approval",
  Approval: "Sourcing",
  Sourcing: "PO Issued",
  "PO Issued": "Delivered",
  Delivered: "Delivered",
};

export function LogisticsMockProvider({ children }: { children: ReactNode }) {
  const [facilities, setFacilities] = useState<FacilityItem[]>([
    { id: "fac-214", facility: "Science Lab - Block B", status: "Maintenance", ticket: "FAC-214", due: "2026-06-02" },
    { id: "fac-000", facility: "Admin Office Roof", status: "Stable", ticket: "-", due: "-" },
    { id: "fac-221", facility: "P4 Classroom Wing", status: "Repair Needed", ticket: "FAC-221", due: "2026-05-31" },
    { id: "fac-225", facility: "Main Water Line", status: "Inspection", ticket: "FAC-225", due: "2026-06-04" },
  ]);
  const [inventory, setInventory] = useState<InventoryItem[]>([
    { id: "inv-1", item: "Classroom Desk", category: "Furniture", stock: 112, threshold: 120 },
    { id: "inv-2", item: "Printer Toner", category: "Office Supply", stock: 8, threshold: 10 },
    { id: "inv-3", item: "Lab Stools", category: "Science", stock: 64, threshold: 60 },
    { id: "inv-4", item: "Projector Cables", category: "ICT", stock: 0, threshold: 6 },
  ]);
  const [fleet, setFleet] = useState<FleetItem[]>([
    { id: "veh-1", unit: "BUS-01", route: "Northern Route", driver: "N. Kayitesi", status: "Ready", fuelRequests: 1 },
    { id: "veh-2", unit: "BUS-02", route: "Eastern Route", driver: "J. Ndayisaba", status: "Service Due", fuelRequests: 3 },
    { id: "veh-3", unit: "VAN-01", route: "Admin Shuttle", driver: "M. Uwase", status: "Ready", fuelRequests: 0 },
  ]);
  const [supportServices, setSupportServices] = useState<SupportServiceItem[]>([
    { id: "svc-1", service: "Feeding Program", uptime: 97, owner: "Catering Team", status: "Stable", monthlyCost: 1400 },
    { id: "svc-2", service: "Utilities", uptime: 93, owner: "Facilities Team", status: "Watch", monthlyCost: 2100 },
    { id: "svc-3", service: "Cleaning", uptime: 96, owner: "Support Team", status: "Stable", monthlyCost: 1300 },
    { id: "svc-4", service: "Security", uptime: 99, owner: "Security Team", status: "Stable", monthlyCost: 1400 },
  ]);
  const [procurement, setProcurement] = useState<ProcurementItem[]>([
    { id: "PR-112", item: "Classroom chairs", vendor: "Kigali Furnishings", amount: 1200, stage: "Approval" },
    { id: "PR-116", item: "Bus spare parts", vendor: "Transit Spares Ltd", amount: 840, stage: "Sourcing" },
    { id: "PR-118", item: "Generator service", vendor: "PowerCare", amount: 450, stage: "PO Issued" },
  ]);
  const [priorityQueue, setPriorityQueue] = useState<string[]>([
    "Repair science lab sink leakage (Block B)",
    "Approve fuel request for school bus route 3",
    "Replace 14 broken classroom desks (P4 wing)",
    "Validate vendor invoice batch INV-T2-014",
  ]);

  const value = useMemo<LogisticsMockState>(() => ({
    facilities,
    inventory,
    fleet,
    supportServices,
    procurement,
    priorityQueue,
    addFacilityTicket: (facility: string, due: string) => {
      const sequence = facilities.length + 230;
      setFacilities((prev) => [
        ...prev,
        {
          id: `fac-${sequence}`,
          facility,
          status: "Inspection",
          ticket: `FAC-${sequence}`,
          due,
        },
      ]);
    },
    updateFacilityStatus: (id, status) => {
      setFacilities((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    },
    issueInventory: (id, qty) => {
      setInventory((prev) => prev.map((item) => (item.id === id ? { ...item, stock: Math.max(0, item.stock - qty) } : item)));
    },
    restockInventory: (id, qty) => {
      setInventory((prev) => prev.map((item) => (item.id === id ? { ...item, stock: item.stock + qty } : item)));
    },
    addInventoryItem: (item) => {
      setInventory((prev) => [...prev, { ...item, id: `inv-${prev.length + 1}` }]);
    },
    updateVehicleStatus: (id, status) => {
      setFleet((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    },
    addFuelRequest: (id) => {
      setFleet((prev) => prev.map((item) => (item.id === id ? { ...item, fuelRequests: item.fuelRequests + 1 } : item)));
    },
    updateSupportStatus: (id, status) => {
      setSupportServices((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    },
    addProcurement: (item) => {
      const sequence = procurement.length + 119;
      setProcurement((prev) => [...prev, { ...item, id: `PR-${sequence}` }]);
    },
    advanceProcurementStage: (id) => {
      setProcurement((prev) => prev.map((item) => (item.id === id ? { ...item, stage: nextStage[item.stage] } : item)));
    },
    resolveQueueItem: (value: string) => {
      setPriorityQueue((prev) => prev.filter((item) => item !== value));
    },
  }), [facilities, inventory, fleet, supportServices, procurement, priorityQueue]);

  return <LogisticsMockContext.Provider value={value}>{children}</LogisticsMockContext.Provider>;
}

export function useLogisticsMock() {
  const ctx = useContext(LogisticsMockContext);
  if (!ctx) {
    throw new Error("useLogisticsMock must be used within LogisticsMockProvider");
  }
  return ctx;
}
