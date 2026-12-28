import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import Directions from "./Directions";

const mockComputeRoutes = jest.fn();
const mockMap = { fitBounds: jest.fn() };
const mockRoutesLibrary = { Route: { computeRoutes: mockComputeRoutes } };

jest.mock("@vis.gl/react-google-maps", () => ({
    ControlPosition: { TOP_CENTER: 1 },
    MapControl: ({ children }: { children: React.ReactNode }) => children,
    useMap: () => mockMap,
    useMapsLibrary: () => mockRoutesLibrary
}));

function makeRoute(distance: number, durationMillis: number, markerCount = 2) {
    const listeners: Array<() => void> = [];
    const markers = Array.from({ length: markerCount }, () => ({
        map: null,
        position: { lat: 1, lng: 2 },
        addListener: jest.fn((_event: string, handler: () => void) => {
            listeners.push(handler);
            return { remove: jest.fn() };
        })
    }));
    return {
        distanceMeters: distance,
        durationMillis,
        description: "",
        warnings: [],
        createPolylines: () => [{ setMap: jest.fn() }],
        createWaypointAdvancedMarkers: async () => markers,
        markers,
        listeners
    };
}

const route = {
    addressFrom: "Utrecht",
    addressTo: "Amsterdam",
    wayPointsArrayString: "",
    travelMode: "DRIVING",
    avoidHighways: false,
    avoidFerries: false,
    avoidTolls: false,
    provideRouteAlternatives: true,
    draggable: true
};

beforeEach(() => {
    mockComputeRoutes.mockReset();
});

it("selects alternatives in sorted order and updates the distance and duration", async () => {
    const distance = { status: "available", readOnly: false, setValue: jest.fn() };
    const duration = { status: "available", readOnly: false, setValue: jest.fn() };
    mockComputeRoutes.mockResolvedValue({
        routes: [makeRoute(2000, 120000), makeRoute(1000, 60000)]
    });

    render(
        <Directions
            route={route}
            mxObjectUpdateArray={{ distanceUpdateAttr: distance, durationUpdateAttr: duration }}
            ARPane={{ title: "Routes" }}
        />
    );
    await waitFor(() => expect(distance.setValue).toHaveBeenCalled());
    expect(Number(distance.setValue.mock.calls[0][0])).toBe(1000);
    expect(Number(duration.setValue.mock.calls[0][0])).toBe(60);

    fireEvent.click(screen.getByTitle("Routes"));
    fireEvent.click(screen.getByRole("button", { name: "Option 2" }));
    expect(Number(distance.setValue.mock.calls[distance.setValue.mock.calls.length - 1][0])).toBe(2000);
    expect(Number(duration.setValue.mock.calls[duration.setValue.mock.calls.length - 1][0])).toBe(120);
});

it("recalculates after dragging a marker and restores the original address", async () => {
    const original = makeRoute(1000, 60000);
    mockComputeRoutes.mockResolvedValue({ routes: [original] });
    render(<Directions route={route} mxObjectUpdateArray={{}} ARPane={{ title: "Routes" }} />);

    await waitFor(() => expect(original.listeners).toHaveLength(2));
    original.markers[0].position = { lat: 52, lng: 5 };
    act(() => original.listeners[0]());
    await waitFor(() =>
        expect(mockComputeRoutes).toHaveBeenLastCalledWith(
            expect.objectContaining({
                origin: { lat: 52, lng: 5 }
            })
        )
    );

    fireEvent.click(await screen.findByRole("button", { name: "Herstel route" }));
    await waitFor(() =>
        expect(mockComputeRoutes).toHaveBeenLastCalledWith(
            expect.objectContaining({
                origin: "Utrecht"
            })
        )
    );
});

it("keeps the previous marker position when recalculation fails", async () => {
    const original = makeRoute(1000, 60000);
    const showError = jest.fn();
    Object.defineProperty(globalThis, "mx", { value: { ui: { error: showError } }, configurable: true });
    const logError = jest.spyOn(console, "error").mockImplementation(() => undefined);
    mockComputeRoutes
        .mockResolvedValueOnce({ routes: [original] })
        .mockRejectedValueOnce(new Error("Routes API unavailable"))
        .mockResolvedValue({ routes: [makeRoute(1000, 60000)] });

    render(<Directions route={route} mxObjectUpdateArray={{}} ARPane={{ title: "Routes" }} />);
    await waitFor(() => expect(original.listeners).toHaveLength(2));
    original.markers[0].position = { lat: 52, lng: 5 };
    act(() => original.listeners[0]());

    await waitFor(() =>
        expect(showError).toHaveBeenCalledWith("Cannot determine directions: Error: Routes API unavailable")
    );
    expect(original.markers[0].position).toEqual({ lat: 1, lng: 2 });
    await waitFor(() =>
        expect(mockComputeRoutes).toHaveBeenLastCalledWith(expect.objectContaining({ origin: "Utrecht" }))
    );
    logError.mockRestore();
});

it("adds API key guidance to a permission denied error", async () => {
    const showError = jest.fn();
    Object.defineProperty(globalThis, "mx", { value: { ui: { error: showError } }, configurable: true });
    const logError = jest.spyOn(console, "error").mockImplementation(() => undefined);
    mockComputeRoutes.mockRejectedValue(
        new Error("ROUTES_COMPUTE_ROUTES: PERMISSION_DENIED: Permission denied on the service.")
    );

    render(<Directions route={route} mxObjectUpdateArray={{}} ARPane={{ title: "Routes" }} />);
    await waitFor(() =>
        expect(showError).toHaveBeenCalledWith(
            "A valid Google Maps API key with access to the Maps JavaScript API and Routes API must be configured.\n\n" +
                "Message from Google: Cannot determine directions: Error: ROUTES_COMPUTE_ROUTES: PERMISSION_DENIED: Permission denied on the service."
        )
    );
    logError.mockRestore();
});

it("passes intermediate stops to Google in order", async () => {
    const original = makeRoute(1000, 60000, 4);
    mockComputeRoutes.mockResolvedValue({ routes: [original] });
    render(
        <Directions
            route={{ ...route, wayPointsArrayString: " Leiden | Haarlem " }}
            mxObjectUpdateArray={{}}
            ARPane={{ title: "Routes" }}
        />
    );

    await waitFor(() =>
        expect(mockComputeRoutes).toHaveBeenCalledWith(
            expect.objectContaining({
                intermediates: [{ location: "Leiden" }, { location: "Haarlem" }]
            })
        )
    );
    await waitFor(() => expect(original.listeners).toHaveLength(4));
    original.markers[1].position = { lat: 52, lng: 4 };
    act(() => original.listeners[1]());
    await waitFor(() =>
        expect(mockComputeRoutes).toHaveBeenLastCalledWith(
            expect.objectContaining({
                intermediates: [{ location: { lat: 52, lng: 4 } }, { location: "Haarlem" }]
            })
        )
    );
});
