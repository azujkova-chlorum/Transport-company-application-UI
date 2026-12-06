<template>
  <div ref="map" class="car-map"></div>
</template>

<script>
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {CarService} from "@/services/CarService";
import goodMarker from "@/assets/marker_good.png"
import warningMarker from "@/assets/marker_warning.png"
import badMarker from "@/assets/marker_bad.png"

export default {
  name: "MainMap",
  data: function () {
    return {
      updater: {}
    }
  },
  mounted() {
    this.map = L.map(this.$refs.map).setView([56.299678, 44.069121], 11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; участники OpenStreetMap'
    }).addTo(this.map);
    this.markers = L.layerGroup().addTo(this.map);
    this.getCars();
    this.updater = this.updateData();
  },
  unmounted() {
    clearInterval(this.updater);
    this.map.remove();
  },
  methods: {
    updateData() {
      return setInterval((this.getCars), 2000);
    },
    getCars() {
      CarService.getAllCars().then(result => {
        if (result.status === 200) {
          this.showCars(result.cars);
        }
      })
    },
    showCars(cars) {
      const opened = this.openedId;
      this.markers.clearLayers();
      cars.filter(c => c.latitude != null && c.longitude != null).forEach(car => {
        const marker = L.marker([car.latitude, car.longitude], {icon: this.getIcon(car)})
            .bindPopup(this.getInfo(car))
            .on('popupopen', () => this.openedId = car.id)
            .on('popupclose', () => { if (this.openedId === car.id) this.openedId = null; });
        marker.addTo(this.markers);
        if (car.id === opened) marker.openPopup();
      });
    },
    getIcon(car) {
      let icon = goodMarker;
      if (car.kmBeforeTo1 <= 0 || car.kmBeforeTo2 <= 0 || car.kmBeforeKr <= 0) {
        icon = badMarker;
      } else if (car.kmBeforeTo1 < car.factTo1 * 0.05
          || car.kmBeforeTo2 < car.factTo2 * 0.05
          || car.kmBeforeKr < car.factKr * 0.05) {
        icon = warningMarker;
      }
      return L.icon({iconUrl: icon, iconSize: [40, 40], iconAnchor: [20, 40], popupAnchor: [0, -36]});
    },
    getInfo(car) {
      return `<div class="info-window">
        <p class="title">${car.brand} ${car.model}</p>
        <p><b>Номер:</b> ${car.licensePlate}</p>
        <p><b>ТО-1 через:</b> ${car.kmBeforeTo1} км.</p>
        <p><b>ТО-2 через:</b> ${car.kmBeforeTo2} км.</p>
        <p><b>КР через:</b> ${car.kmBeforeKr} км.</p>
      </div>`;
    }
  }
}
</script>

<style scoped>
.car-map {
  position: fixed;
  width: 100%;
  height: 100%;
  margin: 0;
  background: #e8f5ee;
}
</style>

<style>
.info-window {
  font-size: 14px;
}

.info-window p {
  margin: 4px 0;
}

.info-window .title {
  font-size: 16px;
  font-weight: bold;
}
</style>
