import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import type * as Leaflet from 'leaflet';
import { formatDistance, GeoPoint } from '../../geo/geo';

export type MapPinTone = 'accent' | 'green' | 'orange' | 'red' | 'neutral';

export interface MapPin {
  id: string;
  title: string;
  subtitle: string;
  meta?: string;
  badge?: string | null;
  badgeTone?: MapPinTone;
  latitude: number;
  longitude: number;
  route: string[];
  distanceMiles?: number | null;
}

interface VenueCluster {
  key: string;
  latitude: number;
  longitude: number;
  pins: MapPin[];
  tone: MapPinTone;
  distanceMiles: number | null;
}

const DEFAULT_US_CENTER: [number, number] = [39.5, -98.35];
const DEFAULT_ZOOM = 4;

@Component({
  selector: 'app-location-map',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './location-map.html',
  styleUrl: './location-map.css',
})
export class LocationMap implements AfterViewInit, OnDestroy {
  readonly pins = input.required<MapPin[]>();
  readonly userLocation = input<GeoPoint | null>(null);
  readonly emptyTitle = input('No mapped locations');
  readonly emptyBody = input('Items with range coordinates will appear on the map.');

  private readonly mapHost = viewChild<ElementRef<HTMLDivElement>>('mapHost');

  protected readonly selectedClusterKey = signal<string | null>(null);

  protected readonly clusters = computed<VenueCluster[]>(() => {
    const grouped = new Map<string, MapPin[]>();
    for (const pin of this.pins()) {
      const key = `${pin.latitude.toFixed(4)},${pin.longitude.toFixed(4)}`;
      const list = grouped.get(key) ?? [];
      list.push(pin);
      grouped.set(key, list);
    }

    const result: VenueCluster[] = [];
    for (const [key, pins] of grouped) {
      const hasGreen = pins.some((p) => p.badgeTone === 'green');
      const hasOrange = pins.some((p) => p.badgeTone === 'orange');
      const tone: MapPinTone = hasGreen ? 'green' : hasOrange ? 'orange' : pins[0].badgeTone ?? 'accent';
      result.push({
        key,
        latitude: pins[0].latitude,
        longitude: pins[0].longitude,
        pins,
        tone,
        distanceMiles: pins[0].distanceMiles ?? null,
      });
    }
    return result;
  });

  protected readonly selectedCluster = computed<VenueCluster | null>(() => {
    const key = this.selectedClusterKey();
    const all = this.clusters();
    if (!key) {
      return all[0] ?? null;
    }
    return all.find((c) => c.key === key) ?? all[0] ?? null;
  });

  private L: typeof Leaflet | null = null;
  private map: Leaflet.Map | null = null;
  private markerLayer: Leaflet.LayerGroup | null = null;
  private destroyed = false;

  constructor() {
    effect(() => {
      const clusters = this.clusters();
      const userLoc = this.userLocation();
      const selectedKey = this.selectedCluster()?.key ?? null;
      if (this.map && this.markerLayer && this.L) {
        this.renderMarkers(clusters, userLoc, selectedKey);
      }
    });
  }

  async ngAfterViewInit(): Promise<void> {
    if (typeof window === 'undefined' || typeof ResizeObserver === 'undefined') {
      return;
    }
    const host = this.mapHost()?.nativeElement;
    if (!host) {
      return;
    }

    try {
      const L = await import('leaflet');
      if (this.destroyed) {
        return;
      }
      this.L = L;
      this.map = L.map(host, {
        center: DEFAULT_US_CENTER,
        zoom: DEFAULT_ZOOM,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(this.map);

      this.markerLayer = L.layerGroup().addTo(this.map);
      this.renderMarkers(this.clusters(), this.userLocation(), this.selectedCluster()?.key ?? null);
      this.fitAll();
    } catch {
      // Gracefully fall back to the side list if Leaflet cannot initialize in headless DOM.
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.map?.remove();
    this.map = null;
    this.markerLayer = null;
  }

  protected focusCluster(cluster: VenueCluster): void {
    this.selectedClusterKey.set(cluster.key);
    this.map?.flyTo([cluster.latitude, cluster.longitude], Math.max(this.map.getZoom(), 9), {
      duration: 0.45,
    });
  }

  protected fitAll(): void {
    if (!this.map || !this.L) {
      return;
    }
    const points: [number, number][] = this.clusters().map((c) => [c.latitude, c.longitude]);
    const userLoc = this.userLocation();
    if (userLoc) {
      points.push([userLoc.latitude, userLoc.longitude]);
    }
    if (points.length === 0) {
      this.map.setView(DEFAULT_US_CENTER, DEFAULT_ZOOM);
      return;
    }
    if (points.length === 1) {
      this.map.setView(points[0], 10);
      return;
    }
    this.map.fitBounds(this.L.latLngBounds(points), { padding: [44, 44], maxZoom: 11 });
  }

  protected distanceLabel(miles: number | null | undefined): string | null {
    return formatDistance(miles);
  }

  private renderMarkers(
    clusters: VenueCluster[],
    userLoc: GeoPoint | null,
    selectedKey: string | null,
  ): void {
    const L = this.L;
    const layer = this.markerLayer;
    if (!L || !layer) {
      return;
    }
    layer.clearLayers();

    if (userLoc) {
      const userIcon = L.divIcon({
        className: 'loc-map__user-dot-wrap',
        html: '<span class="loc-map__user-dot"></span>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      L.marker([userLoc.latitude, userLoc.longitude], { icon: userIcon, title: 'Your location' })
        .addTo(layer);
    }

    for (const cluster of clusters) {
      const count = cluster.pins.length;
      const activeClass = cluster.key === selectedKey ? ' loc-map__pin--active' : '';
      const toneClass = ` loc-map__pin--${cluster.tone}`;
      const label = count > 1 ? String(count) : '';
      const icon = L.divIcon({
        className: 'loc-map__pin-wrap',
        html: `<span class="loc-map__pin${toneClass}${activeClass}">${label}</span>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      const marker = L.marker([cluster.latitude, cluster.longitude], {
        icon,
        title: cluster.pins[0].title,
      });
      marker.on('click', () => {
        this.selectedClusterKey.set(cluster.key);
      });
      marker.addTo(layer);
    }
  }
}
