<template>
    <div class="dashboard-layout">
        <aside>
           <app-sidebar /> 
        </aside>
        <main>
            <router-view />
        </main>
    </div>
</template>
<script setup lang="ts">
import AppSidebar from '@/components/AppSidebar.vue';

</script>