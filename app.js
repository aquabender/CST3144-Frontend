const app = Vue.createApp({
    data() {
        return {
            searchQuery: "",
            sortBy: "topic",
            sortOrder: "ascending",
            showCart: false,
            orderConfirmed: false,
            cart: [],
            customerName: "",
            phone: "",
            apiUrl: "http://localhost:3000",
            lessons: [],
            loading: true,
            loadError: false
        };
    },
    created() {
        this.fetchLessons();
    },
    methods: {
        async fetchLessons() {
            this.loading = true;
            this.loadError = false;
            try {
                const response = await fetch(this.apiUrl + "/lessons");
                if (!response.ok) {
                    throw new Error("Could not load lessons");
                }
                this.lessons = await response.json();
            } catch (error) {
                this.loadError = true;
            } finally {
                this.loading = false;
            }
        },
        checkout() {
            if (this.cart.length === 0 || !this.isNameValid || !this.isPhoneValid) {
                return;
            }

            this.orderConfirmed = true;
            this.cart = [];
            this.customerName = "";
            this.phone = "";
            this.showCart = false;
        },
        toggleCart() {
            this.showCart = !this.showCart;
        },
        removeFromCart(index) {
            const lesson = this.cart[index];
            this.cart.splice(index, 1);
            lesson.space++;

            if (this.cart.length === 0) {
                this.showCart = false;
            }
        },
        addToCart(lesson) {
            if (lesson.space > 0) {
                this.orderConfirmed = false;
                this.cart.push(lesson);
                lesson.space--;
            }
        }
    },
    computed: {
        isNameValid() {
            return /^\p{L}+$/u.test(this.customerName);
        },
        isPhoneValid() {
            return /^[0-9]+$/.test(this.phone);
        },
        sortedLessons() {
            const field = this.sortBy;
            const query = this.searchQuery.trim().toLowerCase();
            const lessons = this.lessons.filter(lesson => {
                return lesson.topic.toLowerCase().includes(query) ||
                    lesson.location.toLowerCase().includes(query) ||
                    String(lesson.price).includes(query) ||
                    String(lesson.space).includes(query);
            });

            lessons.sort((a, b) => {
                if (field === "topic" || field === "location") {
                    return a[field].localeCompare(b[field]);
                }
                return a[field] - b[field];
            });

            if (this.sortOrder === "descending") {
                lessons.reverse();
            }
            return lessons;
        }
    }
});

app.mount("#app");
