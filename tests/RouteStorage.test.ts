import { describe, it, expect, beforeEach } from "vitest";
import { intCV, listCV, tupleCV, uintCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_ROUTE_ID = 101;
const ERR_INVALID_COORDINATES = 102;
const ERR_INVALID_PATH = 103;
const ERR_INVALID_STATUS = 104;
const ERR_INVALID_VERSION = 105;
const ERR_ROUTE_ALREADY_EXISTS = 106;
const ERR_ROUTE_NOT_FOUND = 107;
const ERR_INVALID_TIMESTAMP = 108;
const ERR_INVALID_EVENT_ID = 109;
const ERR_INVALID_DESCRIPTION = 110;
const ERR_INVALID_CAPACITY = 111;
const ERR_UPDATE_NOT_ALLOWED = 112;
const ERR_INVALID_UPDATE_PARAM = 113;
const ERR_MAX_ROUTES_EXCEEDED = 114;
const ERR_INVALID_ROUTE_TYPE = 115;
const ERR_INVALID_LENGTH = 116;
const ERR_INVALID_WIDTH = 117;
const ERR_INVALID_ALTITUDE = 118;
const ERR_INVALID_SPEED_LIMIT = 119;
const ERR_INVALID_ACCESS_LEVEL = 120;
const ERR_INVALID_HAZARD_LEVEL = 121;
const ERR_INVALID_TRAFFIC = 122;
const ERR_INVALID_WEATHER_IMPACT = 123;
const ERR_INVALID_UPDATE_REASON = 124;
const ERR_INVALID_VERIFIER = 125;

interface Coordinate {
  lat: number;
  long: number;
}

interface Route {
  eventId: number;
  coordinates: Coordinate[];
  pathDescription: string;
  status: boolean;
  version: number;
  timestamp: number;
  creator: string;
  routeType: string;
  length: number;
  width: number;
  altitude: number;
  speedLimit: number;
  accessLevel: number;
  hazardLevel: number;
  traffic: number;
  weatherImpact: number;
}

interface RouteVersion {
  version: number;
  timestamp: number;
  updater: string;
  reason: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class RouteStorageMock {
  state: {
    nextRouteId: number;
    maxRoutes: number;
    storageFee: number;
    authorityContract: string | null;
    routes: Map<number, Route>;
    routesByEvent: Map<number, number[]>;
    routeVersions: Map<number, RouteVersion[]>;
    routeVerifiers: Map<number, string[]>;
  } = {
    nextRouteId: 0,
    maxRoutes: 10000,
    storageFee: 500,
    authorityContract: null,
    routes: new Map(),
    routesByEvent: new Map(),
    routeVersions: new Map(),
    routeVerifiers: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  stxTransfers: Array<{ amount: number; from: string; to: string | null }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextRouteId: 0,
      maxRoutes: 10000,
      storageFee: 500,
      authorityContract: null,
      routes: new Map(),
      routesByEvent: new Map(),
      routeVersions: new Map(),
      routeVerifiers: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.stxTransfers = [];
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === this.caller) {
      return { ok: false, value: false };
    }
    if (this.state.authorityContract !== null) {
      return { ok: false, value: false };
    }
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setStorageFee(newFee: number): Result<boolean> {
    if (!this.state.authorityContract) return { ok: false, value: false };
    this.state.storageFee = newFee;
    return { ok: true, value: true };
  }

  createRoute(
    eventId: number,
    coordinates: Coordinate[],
    pathDescription: string,
    routeType: string,
    length: number,
    width: number,
    altitude: number,
    speedLimit: number,
    accessLevel: number,
    hazardLevel: number,
    traffic: number,
    weatherImpact: number
  ): Result<number> {
    if (this.state.nextRouteId >= this.state.maxRoutes) return { ok: false, value: ERR_MAX_ROUTES_EXCEEDED };
    if (eventId <= 0) return { ok: false, value: ERR_INVALID_EVENT_ID };
    if (coordinates.length === 0 || !coordinates.every(c => c.lat >= -90000000 && c.lat <= 90000000 && c.long >= -180000000 && c.long <= 180000000)) return { ok: false, value: ERR_INVALID_COORDINATES };
    if (!pathDescription || pathDescription.length > 500) return { ok: false, value: ERR_INVALID_DESCRIPTION };
    if (!["road", "footpath", "aerial", "marine"].includes(routeType)) return { ok: false, value: ERR_INVALID_ROUTE_TYPE };
    if (length <= 0) return { ok: false, value: ERR_INVALID_LENGTH };
    if (width <= 0) return { ok: false, value: ERR_INVALID_WIDTH };
    if (altitude < -10000) return { ok: false, value: ERR_INVALID_ALTITUDE };
    if (speedLimit > 200) return { ok: false, value: ERR_INVALID_SPEED_LIMIT };
    if (accessLevel > 5) return { ok: false, value: ERR_INVALID_ACCESS_LEVEL };
    if (hazardLevel > 10) return { ok: false, value: ERR_INVALID_HAZARD_LEVEL };
    if (traffic > 100) return { ok: false, value: ERR_INVALID_TRAFFIC };
    if (weatherImpact > 10) return { ok: false, value: ERR_INVALID_WEATHER_IMPACT };
    if (!this.state.authorityContract) return { ok: false, value: ERR_NOT_AUTHORIZED };

    const existingRoutes = this.state.routesByEvent.get(eventId) || [];
    if (existingRoutes.includes(this.state.nextRouteId)) return { ok: false, value: ERR_ROUTE_ALREADY_EXISTS };

    this.stxTransfers.push({ amount: this.state.storageFee, from: this.caller, to: this.state.authorityContract });

    const id = this.state.nextRouteId;
    const route: Route = {
      eventId,
      coordinates,
      pathDescription,
      status: true,
      version: 1,
      timestamp: this.blockHeight,
      creator: this.caller,
      routeType,
      length,
      width,
      altitude,
      speedLimit,
      accessLevel,
      hazardLevel,
      traffic,
      weatherImpact,
    };
    this.state.routes.set(id, route);
    this.state.routesByEvent.set(eventId, [...existingRoutes, id]);
    this.state.routeVersions.set(id, [{ version: 1, timestamp: this.blockHeight, updater: this.caller, reason: "Initial creation" }]);
    this.state.routeVerifiers.set(id, [this.caller]);
    this.state.nextRouteId++;
    return { ok: true, value: id };
  }

  getRoute(id: number): Route | null {
    return this.state.routes.get(id) || null;
  }

  updateRoute(
    routeId: number,
    newCoordinates: Coordinate[],
    newPathDescription: string,
    newStatus: boolean,
    updateReason: string,
    newHazardLevel: number,
    newTraffic: number,
    newWeatherImpact: number
  ): Result<boolean> {
    const route = this.state.routes.get(routeId);
    if (!route) return { ok: false, value: false };
    if (route.creator !== this.caller) return { ok: false, value: false };
    if (newCoordinates.length === 0 || !newCoordinates.every(c => c.lat >= -90000000 && c.lat <= 90000000 && c.long >= -180000000 && c.long <= 180000000)) return { ok: false, value: false };
    if (!newPathDescription || newPathDescription.length > 500) return { ok: false, value: false };
    if (!updateReason || updateReason.length > 200) return { ok: false, value: false };
    if (newHazardLevel > 10) return { ok: false, value: false };
    if (newTraffic > 100) return { ok: false, value: false };
    if (newWeatherImpact > 10) return { ok: false, value: false };

    const newVersion = route.version + 1;
    const updated: Route = {
      ...route,
      coordinates: newCoordinates,
      pathDescription: newPathDescription,
      status: newStatus,
      version: newVersion,
      timestamp: this.blockHeight,
      hazardLevel: newHazardLevel,
      traffic: newTraffic,
      weatherImpact: newWeatherImpact,
    };
    this.state.routes.set(routeId, updated);
    const existingVersions = this.state.routeVersions.get(routeId) || [];
    this.state.routeVersions.set(routeId, [...existingVersions, { version: newVersion, timestamp: this.blockHeight, updater: this.caller, reason: updateReason }]);
    return { ok: true, value: true };
  }

  addVerifier(routeId: number, newVerifier: string): Result<boolean> {
    const route = this.state.routes.get(routeId);
    if (!route) return { ok: false, value: false };
    if (route.creator !== this.caller) return { ok: false, value: false };
    const existingVerifiers = this.state.routeVerifiers.get(routeId) || [];
    if (existingVerifiers.includes(newVerifier)) return { ok: false, value: false };
    this.state.routeVerifiers.set(routeId, [...existingVerifiers, newVerifier]);
    return { ok: true, value: true };
  }

  getRouteCount(): Result<number> {
    return { ok: true, value: this.state.nextRouteId };
  }

  checkRouteExistence(eventId: number, routeId: number): Result<boolean> {
    const routes = this.state.routesByEvent.get(eventId) || [];
    return { ok: true, value: routes.includes(routeId) };
  }
}

describe("RouteStorage", () => {
  let contract: RouteStorageMock;

  beforeEach(() => {
    contract = new RouteStorageMock();
    contract.reset();
  });

  it("creates a route successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const coords: Coordinate[] = [{ lat: 0, long: 0 }];
    const result = contract.createRoute(1, coords, "Path desc", "road", 100, 10, 0, 50, 1, 2, 30, 3);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);

    const route = contract.getRoute(0);
    expect(route?.eventId).toBe(1);
    expect(route?.coordinates).toEqual(coords);
    expect(route?.pathDescription).toBe("Path desc");
    expect(route?.routeType).toBe("road");
    expect(route?.length).toBe(100);
    expect(route?.width).toBe(10);
    expect(route?.altitude).toBe(0);
    expect(route?.speedLimit).toBe(50);
    expect(route?.accessLevel).toBe(1);
    expect(route?.hazardLevel).toBe(2);
    expect(route?.traffic).toBe(30);
    expect(route?.weatherImpact).toBe(3);
    expect(contract.stxTransfers).toEqual([{ amount: 500, from: "ST1TEST", to: "ST2TEST" }]);
  });

  it("rejects without authority contract", () => {
    const coords: Coordinate[] = [{ lat: 0, long: 0 }];
    const result = contract.createRoute(1, coords, "Path desc", "road", 100, 10, 0, 50, 1, 2, 30, 3);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("rejects invalid coordinates", () => {
    contract.setAuthorityContract("ST2TEST");
    const coords: Coordinate[] = [{ lat: 100000000, long: 0 }];
    const result = contract.createRoute(1, coords, "Path desc", "road", 100, 10, 0, 50, 1, 2, 30, 3);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_COORDINATES);
  });

  it("updates a route successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const coords: Coordinate[] = [{ lat: 0, long: 0 }];
    contract.createRoute(1, coords, "Old desc", "road", 100, 10, 0, 50, 1, 2, 30, 3);
    const newCoords: Coordinate[] = [{ lat: 1, long: 1 }];
    const result = contract.updateRoute(0, newCoords, "New desc", false, "Update reason", 4, 50, 5);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const route = contract.getRoute(0);
    expect(route?.coordinates).toEqual(newCoords);
    expect(route?.pathDescription).toBe("New desc");
    expect(route?.status).toBe(false);
    expect(route?.version).toBe(2);
    expect(route?.hazardLevel).toBe(4);
    expect(route?.traffic).toBe(50);
    expect(route?.weatherImpact).toBe(5);
    const versions = contract.state.routeVersions.get(0);
    expect(versions?.length).toBe(2);
    expect(versions?.[1].reason).toBe("Update reason");
  });

  it("rejects update for non-existent route", () => {
    contract.setAuthorityContract("ST2TEST");
    const coords: Coordinate[] = [{ lat: 0, long: 0 }];
    const result = contract.updateRoute(99, coords, "New desc", false, "Reason", 4, 50, 5);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("rejects update by non-creator", () => {
    contract.setAuthorityContract("ST2TEST");
    const coords: Coordinate[] = [{ lat: 0, long: 0 }];
    contract.createRoute(1, coords, "Path desc", "road", 100, 10, 0, 50, 1, 2, 30, 3);
    contract.caller = "ST3FAKE";
    const newCoords: Coordinate[] = [{ lat: 1, long: 1 }];
    const result = contract.updateRoute(0, newCoords, "New desc", false, "Reason", 4, 50, 5);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("adds verifier successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const coords: Coordinate[] = [{ lat: 0, long: 0 }];
    contract.createRoute(1, coords, "Path desc", "road", 100, 10, 0, 50, 1, 2, 30, 3);
    const result = contract.addVerifier(0, "ST4VERIFIER");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const verifiers = contract.state.routeVerifiers.get(0);
    expect(verifiers).toEqual(["ST1TEST", "ST4VERIFIER"]);
  });

  it("rejects adding duplicate verifier", () => {
    contract.setAuthorityContract("ST2TEST");
    const coords: Coordinate[] = [{ lat: 0, long: 0 }];
    contract.createRoute(1, coords, "Path desc", "road", 100, 10, 0, 50, 1, 2, 30, 3);
    const result = contract.addVerifier(0, "ST1TEST");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("returns correct route count", () => {
    contract.setAuthorityContract("ST2TEST");
    const coords: Coordinate[] = [{ lat: 0, long: 0 }];
    contract.createRoute(1, coords, "Path1", "road", 100, 10, 0, 50, 1, 2, 30, 3);
    contract.createRoute(2, coords, "Path2", "footpath", 200, 20, 100, 60, 2, 3, 40, 4);
    const result = contract.getRouteCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("checks route existence correctly", () => {
    contract.setAuthorityContract("ST2TEST");
    const coords: Coordinate[] = [{ lat: 0, long: 0 }];
    contract.createRoute(1, coords, "Path desc", "road", 100, 10, 0, 50, 1, 2, 30, 3);
    const result = contract.checkRouteExistence(1, 0);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const result2 = contract.checkRouteExistence(1, 99);
    expect(result2.ok).toBe(true);
    expect(result2.value).toBe(false);
  });

  it("rejects route creation with empty coordinates", () => {
    contract.setAuthorityContract("ST2TEST");
    const coords: Coordinate[] = [];
    const result = contract.createRoute(1, coords, "Path desc", "road", 100, 10, 0, 50, 1, 2, 30, 3);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_COORDINATES);
  });

  it("rejects route creation with max routes exceeded", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.state.maxRoutes = 1;
    const coords: Coordinate[] = [{ lat: 0, long: 0 }];
    contract.createRoute(1, coords, "Path1", "road", 100, 10, 0, 50, 1, 2, 30, 3);
    const result = contract.createRoute(1, coords, "Path2", "footpath", 200, 20, 100, 60, 2, 3, 40, 4);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_ROUTES_EXCEEDED);
  });

  it("sets authority contract successfully", () => {
    const result = contract.setAuthorityContract("ST2TEST");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.authorityContract).toBe("ST2TEST");
  });

  it("rejects invalid authority contract", () => {
    const result = contract.setAuthorityContract("ST1TEST");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });
});