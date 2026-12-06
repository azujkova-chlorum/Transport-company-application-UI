<template>
  <div id="mySidenav" class="sidenav">
    <button v-if="this.hasRole(['ADMIN', 'DISPATCHER'])" v-on:click="setMenuItem" :class="{active: selectedItem === 'release'}" id = 'release'>Выпуск на линию</button>
    <button v-if="this.hasRole(['ADMIN', 'INSPECTOR'])" v-on:click="setMenuItem" :class="{active: selectedItem === 'inspection'}" id = 'inspection'>Предрейсовый контроль</button>
    <button v-if="this.hasRole(['ADMIN', 'MEDIC'])" v-on:click="setMenuItem" :class="{active: selectedItem === 'medical'}" id = 'medical'>Медосмотр</button>
    <button v-if="this.hasRole(['ADMIN', 'DISPATCHER', 'MECHANIC', 'INSPECTOR'])" v-on:click="setMenuItem" :class="{active: selectedItem === 'orders'}" id = 'orders'>Заявки на ремонт</button>
    <button v-if="this.hasRole(['ADMIN', 'DISPATCHER'])" v-on:click="setMenuItem" :class="{active: selectedItem === 'map'}" id = 'map'>Карта</button>
    <button v-if="this.hasRole(['ADMIN', 'DISPATCHER'])" v-on:click="setMenuItem" :class="{active: selectedItem === 'cars'}" id = 'cars'>Транспорт</button>
    <button v-if="this.hasRole(['ADMIN', 'DISPATCHER'])" v-on:click="setMenuItem" :class="{active: selectedItem === 'drivers'}" id = 'drivers'>Водители</button>
    <button v-if="this.hasRole(['ADMIN'])" v-on:click="setMenuItem" :class="{active: selectedItem === 'users'}" id = 'users'>Пользователи</button>
    <button v-if="this.hasRole(['ADMIN'])" v-on:click="setMenuItem" :class="{active: selectedItem === 'correcting'}" id = 'correcting'>Корректировка</button>
    <button v-if="this.hasRole(['ADMIN', 'DISPATCHER'])" v-on:click="setMenuItem" :class="{active: selectedItem === 'calendar'}" id = 'calendar'>Расписание воздействий</button>
    <button v-if="this.hasRole(['ADMIN', 'DISPATCHER'])" v-on:click="setMenuItem" :class="{active: selectedItem === 'report'}" id = 'report'>Финансовый прогноз</button>
  </div>

  <div id="main">
    <MainMap v-if="this.hasRole(['ADMIN', 'DISPATCHER']) && this.selectedItem === 'map'"></MainMap>
    <ReleasePanel v-if="this.selectedItem === 'release'"></ReleasePanel>
    <InspectionPanel v-if="this.selectedItem === 'inspection'"></InspectionPanel>
    <MedicalPanel v-if="this.selectedItem === 'medical'"></MedicalPanel>
    <WorkOrdersPanel v-if="this.selectedItem === 'orders'"></WorkOrdersPanel>
    <CarsPanel v-if="this.selectedItem === 'cars'"></CarsPanel>
    <DriversPanel v-if="this.selectedItem === 'drivers'"></DriversPanel>
    <UsersPanel v-if="this.selectedItem ==='users'"></UsersPanel>
    <CorrectingPanel v-if="this.selectedItem === 'correcting'"></CorrectingPanel>
    <CalendarPanel v-if="this.selectedItem === 'calendar'"></CalendarPanel>
    <FinancialReport v-if="this.selectedItem === 'report'"></FinancialReport>
  </div>
</template>

<script>
import MainMap from "@/pages/main/components/map/MainMap";
import CarsPanel from "@/pages/main/components/cars/CarsPanel";
import UsersPanel from "@/pages/main/components/users/UsersPanel";
import DriversPanel from "@/pages/main/components/drivers/DriversPanel";
import CorrectingPanel from "@/pages/main/components/correcting/CorrectingPanel";
import CalendarPanel from "@/pages/main/components/calendar/CalendarPanel";
import FinancialReport from "@/pages/main/components/financialReport/FinancialReport";
import ReleasePanel from "@/pages/main/components/release/ReleasePanel";
import InspectionPanel from "@/pages/main/components/release/InspectionPanel";
import MedicalPanel from "@/pages/main/components/release/MedicalPanel";
import WorkOrdersPanel from "@/pages/main/components/release/WorkOrdersPanel";
export default {
  name: "MainMenu",
  components: {ReleasePanel, InspectionPanel, MedicalPanel, WorkOrdersPanel, FinancialReport, CalendarPanel, CorrectingPanel, DriversPanel, UsersPanel, CarsPanel, MainMap},
  emits: ["changeMenuItem"],
  data(){
    return{
      selectedItem: "map"
    }
  },
  mounted() {
    this.$nextTick(() => {
      const first = document.querySelector('#mySidenav button');
      if (first) {
        this.selectedItem = first.id;
        this.$emit("changeMenuItem", first.innerText);
      }
    });
  },

  methods:{
    setMenuItem: function (event){
      this.selectedItem = event.target.id;
      this.$emit("changeMenuItem", event.target.outerText)
    },
    hasRole(rolesArr){
      let roles = JSON.parse(localStorage.getItem('user')).roles;
      console.log(roles);
      for (let i=0; i<roles.length;i++){
        if(rolesArr.indexOf(roles[i].replace("ROLE_", "")) !== -1){
          return true;
        }
      }
      return false;
    }
  }
}
</script>

<style scoped>
.sidenav {
  height: 100%;
  width: 160px;
  position: fixed;
  z-index: 1;
  top: 60px;
  left: 0;
  background-color: var(--green-light);
  overflow-x: hidden;
  padding-top: 10px;
  border-right: 1px solid var(--green-hover);
}

.sidenav button {
  width: 100%;
  border-style: none;
  background-color: transparent;
  cursor: pointer;
  padding: 9px 8px 9px 6px;
  margin-top: 3px;
  text-decoration: none;
  font-size: 18px;
  color: #000000;
  display: block;
}

.sidenav button:hover {
  background-color: var(--green-hover);
}

.sidenav button.active {
  background-color: var(--green);
  color: white;
}

#main {
  position: fixed;
  top:0;
  left: 0;
  height: 100%;
  width: 100%;
  padding-top:60px;
  box-sizing: border-box;
  padding-left: 160px;
}

</style>