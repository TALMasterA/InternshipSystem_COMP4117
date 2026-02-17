import { createRouter, createWebHistory } from 'vue-router';
import Login from './components/Login.vue';
import StudentDashboard from './components/StudentDashboard.vue';
import PODashboard from './components/PODashboard.vue';
import POReviewDetails from './components/POReviewDetails.vue';
import StudentPhase2Contract from './components/StudentPhase2Contract.vue';
import SubmissionForm from './components/SubmissionForm.vue';

const routes = [
    {
        path: '/',
        redirect: '/login'
    },
    {
        path: '/login',
        name: 'Login',
        component: Login
    },
    {
        path: '/student-dashboard',
        name: 'StudentDashboard',
        component: StudentDashboard
    },
    {
        path: '/submission-form',
        name: 'SubmissionForm',
        component: SubmissionForm
    },
    {
        path: '/review-submission',
        name: 'ReviewSubmission',
        component: () => import('./components/ReviewSubmission.vue')
    },
    {
        path: '/po-dashboard',
        name: 'PODashboard',
        component: PODashboard
    },
    {
        path: '/po-dashboard-phase2',
        name: 'PODashboardPhase2',
        component: () => import('./components/PODashboardPhase2.vue')
    },
    {
        path: '/po-review-details/:id',
        name: 'POReviewDetails',
        component: POReviewDetails
    },
    {
        path: '/student-phase2-contract',
        name: 'StudentPhase2Contract',
        component: StudentPhase2Contract
    }
];

const router = createRouter({
    history: createWebHistory(),
    routes
});

export default router;
