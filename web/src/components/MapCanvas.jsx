import { useEffect, useRef, useState } from 'react';
import { EMOTIONS, sealIcon } from '../emotions.js';

function rgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** 地图画布：标记 / 聚合 / 情绪热力三种视图 */
export default function MapCanvas({ stories, view, selectedId, onSelect, onCreate, onReady }) {
  const hostRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef([]);
  const handlers = useRef({ onSelect, onCreate });
  const markerClickRef = useRef(false); // 标记点击抑制：避免同时触发地图创建的点击
  const [failed, setFailed] = useState(false);
  handlers.current = { onSelect, onCreate };

  useEffect(() => {
    const TMap = window.TMap;
    if (!TMap || !hostRef.current || mapRef.current) return;

    try {
      const map = new TMap.Map(hostRef.current, {
        zoom: 11,
        center: new TMap.LatLng(31.2304, 121.4737),
        showControl: true,
      });
      mapRef.current = map;
      map.on('click', (evt) => {
        // 若点击落在标记上（标记的 click 已置位），跳过创建故事
        if (markerClickRef.current) {
          markerClickRef.current = false;
          return;
        }
        const pos = evt.latLng;
        if (pos) handlers.current.onCreate?.({ lat: pos.getLat(), lng: pos.getLng() });
      });
      onReady?.(true);
    } catch (err) {
      console.error('地图初始化失败', err);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    const TMap = window.TMap;
    const map = mapRef.current;
    if (!TMap || !map) return;

    layersRef.current.forEach((layer) => {
      try { layer.setMap(null); } catch { /* 忽略已销毁图层 */ }
    });
    layersRef.current = [];

    const positions = stories.map((s) => ({
      id: s.id,
      position: new TMap.LatLng(s.location.lat, s.location.lng),
    }));
    if (!positions.length) return;

    if (view === 'cluster') {
      const cluster = new TMap.MarkerCluster({
        id: `cluster-${Date.now()}`,
        map,
        enableDefaultStyle: true,
        minimumClusterSize: 2,
        geometries: positions,
        zoomOnClick: true,
        gridSize: 56,
        averageCenter: false,
        maxZoom: 15,
      });
      cluster.on('click', (evt) => {
        const id = evt.geometry?.id;
        if (id) {
          markerClickRef.current = true;
          setTimeout(() => { markerClickRef.current = false; }, 80);
          handlers.current.onSelect?.(id);
        }
      });
      layersRef.current.push(cluster);
      return;
    }

    if (view === 'heat') {
      const circleStyles = {};
      const markerStyles = {};
      Object.entries(EMOTIONS).forEach(([key, cfg]) => {
        circleStyles[key] = new TMap.CircleStyle({ color: rgba(cfg.color, 0.2), showBorder: false });
        markerStyles[key] = new TMap.MarkerStyle({
          width: 22, height: 22, anchor: { x: 11, y: 11 }, src: sealIcon(cfg.color, cfg.glyph, 22),
        });
      });
      const heat = new TMap.MultiCircle({
        map,
        styles: circleStyles,
        geometries: stories.map((s) => ({
          id: `heat-${s.id}`,
          styleId: s.emotion,
          center: new TMap.LatLng(s.location.lat, s.location.lng),
          radius: 750,
        })),
      });
      const dots = new TMap.MultiMarker({
        map,
        styles: markerStyles,
        geometries: stories.map((s) => ({
          id: s.id,
          styleId: s.emotion,
          position: new TMap.LatLng(s.location.lat, s.location.lng),
        })),
      });
      dots.on('click', (evt) => {
        if (evt.geometry?.id) {
          markerClickRef.current = true;
          setTimeout(() => { markerClickRef.current = false; }, 80);
          handlers.current.onSelect?.(evt.geometry.id);
        }
      });
      layersRef.current.push(heat, dots);
      return;
    }

    const styles = {};
    Object.entries(EMOTIONS).forEach(([key, cfg]) => {
      styles[key] = new TMap.MarkerStyle({
        width: 38, height: 38, anchor: { x: 19, y: 19 }, src: sealIcon(cfg.color, cfg.glyph, 38),
      });
    });
    const markers = new TMap.MultiMarker({
      map,
      styles,
      geometries: stories.map((s) => ({
        id: s.id,
        styleId: s.emotion,
        position: new TMap.LatLng(s.location.lat, s.location.lng),
      })),
    });
    markers.on('click', (evt) => {
      if (evt.geometry?.id) {
        markerClickRef.current = true;
        setTimeout(() => { markerClickRef.current = false; }, 80);
        handlers.current.onSelect?.(evt.geometry.id);
      }
    });
    layersRef.current.push(markers);
  }, [stories, view]);

  useEffect(() => {
    if (!selectedId || !mapRef.current || !window.TMap) return;
    const story = stories.find((s) => s.id === selectedId);
    if (story) {
      mapRef.current.panTo(new window.TMap.LatLng(story.location.lat, story.location.lng));
    }
  }, [selectedId]);

  return (
    <div className="map-shell">
      <div ref={hostRef} className="map-canvas" role="application" aria-label="城市故事地图" />
      {failed && (
        <div className="map-fallback" role="status">
          <p className="map-fallback__title">地图暂时无法加载</p>
          <p className="map-fallback__text">
            请检查网络或在 WorkBuddy 预览环境打开。故事仍可在左侧列表中浏览。
          </p>
        </div>
      )}
      <div className="map-hint" aria-hidden="true">点击地图任意位置 · 留下你的故事</div>
    </div>
  );
}
