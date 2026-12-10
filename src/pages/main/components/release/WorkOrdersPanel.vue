<template>
  <div class="rl-page">
    <p class="rl-title">Заявки на ремонт</p>
    <p class="rl-sub">Неисправности поступают с предрейсового контроля или со слов водителя. Плановые заявки формируются при приближении ТО.</p>

    <div v-if="loadError" class="rl-msg bad" role="alert">{{ loadError }}</div>
    <div v-if="actionError" class="rl-msg bad" role="alert">{{ actionError }}</div>
    <div class="rl-card wo-new">
      <b>Новая заявка</b>
      <select class="rl-select" v-model="newCar" aria-label="Транспортное средство">
        <option v-for="c in cars" :key="c.id" :value="c.id">{{ c.garageNo }} · {{ c.brand }} {{ c.model }}</option>
      </select>
      <input class="rl-input wo-desc" v-model.trim="newDesc" aria-label="Описание неисправности" placeholder="Описание неисправности (со слов водителя)">
      <button class="rl-btn" :disabled="pending || loading || !newCar || !newDesc" @click="create">Создать</button>
    </div>

    <div v-for="w in orders" :key="w.id" :class="['rl-card', 'wo', {closed: w.status === 'CLOSED', plan: w.source === 'PLAN'}]">
      <div class="wo-top">
        <span class="wo-car">{{ w.garageNo }} · {{ w.car }} <span class="rl-muted">{{ w.licensePlate }}</span></span>
        <span :class="['rl-chip', chip(w)]">{{ statusText(w.status) }}</span>
      </div>
      <div v-if="w.source === 'PLAN'" class="wo-desc-text">
        <b>{{ maintenanceLabel(w.maintType) }}</b>
        <span v-if="w.remainingKm != null"> · Остаток {{ formatKm(w.remainingKm) }} км</span>
      </div>
      <div v-else class="wo-desc-text">{{ w.description }}</div>
      <div v-if="w.closedReason" class="wo-outcome">{{ outcomeText(w) }}</div>
      <div class="wo-bottom">
        <span class="rl-muted">{{ sourceText(w.source) }} · создана {{ w.created }}<span v-if="w.closed"> · закрыта {{ w.closed }}</span></span>
        <span v-if="canProcess">
          <button v-if="w.status === 'OPEN'" class="rl-btn outline" :disabled="pending || loading" @click="setStatus(w, 'IN_PROGRESS')">Взять в работу</button>
          <button v-if="w.status !== 'CLOSED'" class="rl-btn" :disabled="pending || loading" @click="setStatus(w, 'CLOSED')">
            {{ w.source === 'PLAN' ? 'ТО выполнено' : 'Ремонт выполнен' }}
          </button>
        </span>
      </div>
    </div>
    <div v-if="!loading && !loadError && !orders.length" class="rl-card rl-muted">Заявок нет</div>
  </div>
</template>

<script>
import {WorkOrderService} from "@/services/WorkOrderService";
import {InspectionService} from "@/services/InspectionService";
import {apiErrorMessage} from "@/utils/ApiError";

export default {
  name: "WorkOrdersPanel",
  props: {canProcess: Boolean},
  data() {
    return {orders: [], cars: [], newCar: null, newDesc: '', pending: false, loading: true, loadError: '', actionError: '', timer: null};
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
        [this.orders, this.cars] = await Promise.all([WorkOrderService.getActual(), InspectionService.getCars()]);
        if (!this.cars.some(car => car.id === this.newCar)) this.newCar = this.cars[0]?.id ?? null;
        this.loadError = '';
      } catch (error) {
        this.loadError = apiErrorMessage(error, 'Не удалось загрузить заявки.');
      } finally {
        this.loading = false;
      }
    },
    chip(order) {
      if (order.closedReason === 'CANCELLED') return 'gray';
      if (order.source === 'PLAN' && order.status === 'OPEN') return 'ready';
      return {OPEN: 'blocked', IN_PROGRESS: 'online', CLOSED: 'ready'}[order.status];
    },
    statusText(status) {
      return {OPEN: 'открыта', IN_PROGRESS: 'в работе', CLOSED: 'закрыта'}[status];
    },
    sourceText(source) {
      return {INSPECTION: 'по результатам техконтроля', DRIVER: 'со слов водителя', PLAN: 'плановая'}[source];
    },
    maintenanceLabel(type) {
      return {TO1: 'ТО-1', TO2: 'ТО-2', KR: 'Капитальный ремонт'}[type];
    },
    formatKm(value) {
      return new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 3}).format(value);
    },
    outcomeText(order) {
      if (order.closedReason === 'CANCELLED') return 'Отменена после изменения нормативов';
      return order.source === 'PLAN' ? 'ТО выполнено' : 'Ремонт выполнен';
    },
    async setStatus(order, status) {
      this.pending = true;
      this.actionError = '';
      try {
        await WorkOrderService.changeStatus(order.id, status);
      } catch (error) {
        this.actionError = apiErrorMessage(error, 'Не удалось изменить статус заявки.');
      } finally {
        await this.load();
        this.pending = false;
      }
    },
    async create() {
      this.pending = true;
      this.actionError = '';
      try {
        await WorkOrderService.create(this.newCar, this.newDesc);
        this.newDesc = '';
        await this.load();
      } catch (error) {
        this.actionError = apiErrorMessage(error, 'Не удалось создать заявку.');
      } finally {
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
.wo-new { display: flex; gap: 10px; align-items: center; }
.wo-desc { flex: 1; }
.wo-top, .wo-bottom { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.wo-car { font-size: 17px; font-weight: 700; }
.wo-desc-text { font-size: 16px; margin: 8px 0; color: #c0392b; }
.wo.closed .wo-desc-text { color: inherit; }
.wo-bottom button { margin-left: 8px; }

.wo.plan { border-left: 3px solid var(--green); }
.wo.plan .wo-desc-text { color: var(--green-dark); }
.wo-outcome { margin: 8px 0; font-weight: 600; }
.wo-new, .wo-bottom { flex-wrap: wrap; }
</style>
