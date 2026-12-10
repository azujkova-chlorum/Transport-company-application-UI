<template>
  <div class="rl-page">
    <p class="rl-title">Выпуск на линию</p>
    <p class="rl-sub">Путевой лист можно оформить только для транспорта, прошедшего предрейсовый контроль, с допущенным водителем и без просроченного ТО.</p>

    <div class="rl-tiles">
      <div class="rl-tile"><div class="n">{{ count('ready') }}</div><div class="t">готовы к выпуску</div></div>
      <div class="rl-tile blue"><div class="n">{{ count('online') }}</div><div class="t">на линии</div></div>
      <div class="rl-tile warn"><div class="n">{{ count('blocked') }}</div><div class="t">заблокированы после техконтроля</div></div>
      <div class="rl-tile warn"><div class="n">{{ count('denied') }}</div><div class="t">не допущены к выпуску</div></div>
    </div>

    <div v-if="loadError" class="rl-msg bad" role="alert">{{ loadError }}</div>
    <div v-if="message" :class="['rl-msg', message.ok ? 'ok' : 'bad']" :role="message.ok ? 'status' : 'alert'">
      {{ message.text }}
      <ul v-if="message.reasons?.length">
        <li v-for="reason in message.reasons" :key="reason">{{ reason }}</li>
      </ul>
    </div>

    <table class="rl-table">
      <tr>
        <th>Гар. №</th><th>Транспорт</th><th>Водитель</th><th>Техконтроль</th><th>Медосмотр</th><th>ТО</th><th>Статус</th><th>Маршрут</th><th></th>
      </tr>
      <tr v-for="car in board" :key="car.id" :class="{blocked: car.status === 'BLOCKED'}">
        <td>{{ car.garageNo }}</td>
        <td>
          <b>{{ car.brand }} {{ car.model }}</b><br>
          <span class="rl-muted">{{ car.licensePlate }} · {{ car.vehicleClass === 'M2' ? 'маршрутное такси' : 'автобус' }}</span>
          <ul v-if="car.status !== 'ON_LINE' && car.reasons.length" class="rl-reasons">
            <li v-for="r in car.reasons" :key="r">{{ r }}</li>
          </ul>
        </td>
        <td>{{ car.driverName || '—' }}</td>
        <td><span :class="car.inspected ? 'rl-ok' : 'rl-bad'">{{ car.inspected ? '✓ пройден' : '✗ нет' }}</span></td>
        <td><span :class="car.driverAdmitted ? 'rl-ok' : 'rl-bad'">{{ car.driverAdmitted ? '✓ допущен' : '✗ нет' }}</span></td>
        <td><span :class="toClass(car)">{{ toText(car) }}</span></td>
        <td><span :class="['rl-chip', chipClass(car)]">{{ statusText(car) }}</span></td>
        <td>
          <span v-if="car.status === 'ON_LINE'">{{ car.waybill }}</span>
          <select v-else class="rl-select" v-model="selectedRoute[car.id]" :disabled="pending || car.reasons.length > 0" aria-label="Маршрут">
            <option v-for="r in routes" :key="r.id" :value="r.id">{{ r.number }} {{ r.name }}</option>
          </select>
        </td>
        <td>
          <button v-if="car.status === 'ON_LINE'" class="rl-btn outline" :disabled="pending || loading" @click="returnCar(car)">Вернуть с линии</button>
          <button v-else class="rl-btn" :disabled="pending || loading || !!loadError || car.reasons.length > 0 || !selectedRoute[car.id]" @click="release(car)">Выпустить</button>
        </td>
      </tr>
    </table>

    <p class="rl-title">Путевые листы за сегодня</p>
    <table class="rl-table">
      <tr><th>Номер</th><th>Транспорт</th><th>Водитель</th><th>Маршрут</th><th>Выезд</th><th>Возврат</th><th>Пробег за смену, км</th></tr>
      <tr v-for="w in waybills" :key="w.id">
        <td>{{ w.number }}</td><td>{{ w.garageNo }} · {{ w.car }}</td><td>{{ w.driver }}</td><td>{{ w.route }}</td>
        <td>{{ w.issued }}</td><td>{{ w.closed || 'на линии' }}</td><td>{{ w.distance }}</td>
      </tr>
      <tr v-if="!waybills.length"><td colspan="7" class="rl-muted">Сегодня путевые листы еще не оформлялись</td></tr>
    </table>
  </div>
</template>

<script>
import {ReleaseService} from "@/services/ReleaseService";
import {WaybillService} from "@/services/WaybillService";
import {apiErrorMessage} from "@/utils/ApiError";

export default {
  name: "ReleasePanel",
  data() {
    return {board: [], routes: [], waybills: [], selectedRoute: {}, message: null, loadError: '', pending: false, loading: false, timer: null};
  },
  mounted() {
    this.load();
    this.timer = setInterval(() => { if (!this.pending && !this.loading) this.load(); }, 5000);
  },
  beforeUnmount() {
    clearInterval(this.timer);
  },
  methods: {
    async load() {
      this.loading = true;
      try {
        [this.routes, this.board, this.waybills] = await Promise.all([
          ReleaseService.getRoutes(), ReleaseService.getBoard(), WaybillService.getActual()
        ]);
        this.board.forEach((car, index) => {
          if (this.routes.length && !this.routes.some(route => route.id === this.selectedRoute[car.id])) {
            this.selectedRoute[car.id] = this.routes[index % this.routes.length].id;
          }
        });
        this.loadError = '';
      } catch (error) {
        this.loadError = apiErrorMessage(error, 'Не удалось обновить данные выпуска.');
      } finally {
        this.loading = false;
      }
    },
    state(car) {
      if (car.status === 'ON_LINE') return 'online';
      if (car.status === 'BLOCKED') return 'blocked';
      return car.reasons.length ? 'denied' : 'ready';
    },
    count(status) {
      return this.board.filter(car => this.state(car) === status).length;
    },
    chipClass(car) {
      return {online: 'online', blocked: 'blocked', denied: 'gray', ready: 'ready'}[this.state(car)];
    },
    statusText(car) {
      return {online: 'на линии', blocked: 'заблокирован', denied: 'нет допуска', ready: 'готов'}[this.state(car)];
    },
    nearestMaintenance(car) {
      return [
        {name: 'ТО-1', km: car.kmBeforeTo1},
        {name: 'ТО-2', km: car.kmBeforeTo2},
        {name: 'КР', km: car.kmBeforeKr}
      ].reduce((nearest, item) => item.km < nearest.km ? item : nearest);
    },
    toClass(car) {
      const {km} = this.nearestMaintenance(car);
      return km <= 0 ? 'rl-bad' : (km < 300 ? 'rl-warn' : 'rl-ok');
    },
    toText(car) {
      const {name, km} = this.nearestMaintenance(car);
      return km <= 0 ? name + ' просрочено' : name + ' через ' + Math.round(km) + ' км';
    },
    async release(car) {
      this.pending = true;
      try {
        const {number} = await WaybillService.release(car.id, car.driverId, this.selectedRoute[car.id]);
        this.message = {ok: true, text: 'Оформлен путевой лист ' + number + ' — ' + car.brand + ' ' + car.model + ' выпущен на линию'};
      } catch (error) {
        const reasons = error.response?.data?.reasons;
        this.message = error.response?.status === 409 && Array.isArray(reasons) && reasons.length
          ? {ok: false, text: 'Выпуск запрещён', reasons}
          : {ok: false, text: apiErrorMessage(error, 'Не удалось оформить путевой лист.')};
      } finally {
        await this.load();
        this.pending = false;
      }
    },
    async returnCar(car) {
      this.pending = true;
      const number = car.waybill?.split(' / ')[0];
      const waybill = this.waybills.find(item => !item.closed && item.number === number);
      try {
        if (waybill) {
          await WaybillService.close(waybill.id);
          this.message = {ok: true, text: car.brand + ' ' + car.model + ' вернулся с линии, путевой лист ' + number + ' закрыт'};
        } else {
          this.message = {ok: false, text: 'Открытый путевой лист не найден. Данные выпуска обновлены.'};
        }
      } catch (error) {
        this.message = {ok: false, text: apiErrorMessage(error, 'Не удалось закрыть путевой лист.')};
      } finally {
        await this.load();
        this.pending = false;
      }
    }
  }
};
</script>

<style scoped>
.rl-page { padding: 20px 28px; font-family: Avenir, Helvetica, Arial, sans-serif; color: #1f2a24; box-sizing: border-box; height: 100%; overflow-y: auto; text-align: left; }
.rl-title { font-size: 22px; font-weight: 700; margin: 6px 0 14px; }
.rl-sub { font-size: 15px; color: #5d6b63; margin: -8px 0 16px; }
.rl-tiles { display: flex; gap: 14px; margin-bottom: 20px; flex-wrap: wrap; }
.rl-tile { flex: 1; min-width: 150px; background: var(--green-light); border-radius: 10px; padding: 12px 16px; }
.rl-tile .n { font-size: 30px; font-weight: 700; color: var(--green-dark); }
.rl-tile .t { font-size: 14px; color: #44524a; }
.rl-tile.warn { background: #fdecea; } .rl-tile.warn .n { color: #c0392b; }
.rl-tile.blue { background: #e8f0fb; } .rl-tile.blue .n { color: #2c5aa0; }
.rl-table { width: 100%; border-collapse: collapse; font-size: 15px; margin-bottom: 26px; }
.rl-table th { text-align: left; font-size: 13px; color: #5d6b63; font-weight: 600; padding: 8px 8px; border-bottom: 2px solid var(--green-hover); }
.rl-table td { padding: 9px 8px; border-bottom: 1px solid #e6ece8; vertical-align: top; }
.rl-table tr.blocked td { background: #fff6f5; }
.rl-ok { color: var(--green-dark); font-weight: 700; }
.rl-bad { color: #c0392b; font-weight: 700; }
.rl-muted { color: #8a968f; }
.rl-reasons { margin: 4px 0 0; padding-left: 16px; color: #c0392b; font-size: 13px; }
.rl-chip { display: inline-block; padding: 3px 10px; border-radius: 12px; font-size: 13px; font-weight: 600; white-space: nowrap; }
.rl-chip.ready { background: var(--green-light); color: var(--green-dark); }
.rl-chip.online { background: #e8f0fb; color: #2c5aa0; }
.rl-chip.blocked { background: #fdecea; color: #c0392b; }
.rl-chip.gray { background: #eef1ef; color: #5d6b63; }
.rl-btn { background: var(--green); color: #fff; border: none; border-radius: 6px; padding: 7px 14px; font-size: 14px; cursor: pointer; }
.rl-btn:hover { background: var(--green-dark); }
.rl-btn:disabled { background: #c9d3cd; cursor: not-allowed; }
.rl-btn.outline { background: #fff; color: var(--green-dark); border: 1px solid var(--green); }
.rl-btn.red { background: #c0392b; } .rl-btn.red:hover { background: #a93226; }
.rl-btn.big { font-size: 18px; padding: 12px 22px; border-radius: 8px; }
.rl-select, .rl-input { border: 1px solid #c9d3cd; border-radius: 6px; padding: 6px 8px; font-size: 14px; background: #fff; }
.rl-msg { padding: 12px 16px; border-radius: 8px; margin-bottom: 16px; font-size: 15px; }
.rl-msg.ok { background: var(--green-light); color: var(--green-dark); }
.rl-msg.bad { background: #fdecea; color: #c0392b; }
.rl-card { background: #fff; border: 1px solid #e0e8e3; border-radius: 10px; padding: 14px 16px; margin-bottom: 12px; }
.rl-warn { color: #b9770e; font-weight: 700; }
</style>
