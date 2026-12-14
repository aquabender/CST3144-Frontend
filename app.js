const app = Vue.createApp({
    data() {
        return {
            searchQuery: "",
            sortBy: "topic",
            sortOrder: "ascending",
            showCart: false,
            orderConfirmed: false,
            availabilityError: false,
            submitting: false,
            checkoutError: "",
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
        async updateAvailability(order) {
            // Read saved counts because the cart already reduced the displayed counts.
            const response = await fetch(this.apiUrl + "/lessons");
            if (!response.ok) {
                throw new Error("Could not load current availability");
            }
            const lessons = await response.json();
            for (let i = 0; i < order.lessonIDs.length; i++) {
                const lesson = lessons.find(item => item.id === order.lessonIDs[i]);
                if (!lesson || lesson.space < order.spaces[i]) {
                    throw new Error("Lesson unavailable");
                }

                lesson.space -= order.spaces[i];
                const update = await fetch(this.apiUrl + "/lessons/" + lesson._id, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ space: lesson.space })
                });
                const result = await update.json();
                if (!update.ok || !result.acknowledged || result.matchedCount !== 1) {
                    throw new Error("Could not update availability");
                }
            }
            this.lessons = lessons;
        },
        async checkout() {
            if (this.submitting || !this.cart.length || !this.isNameValid || !this.isPhoneValid) {
                return;
            }

            const order = {
                name: this.customerName,
                phone: this.phone,
                lessonIDs: [],
                spaces: []
            };

            // Each lesson ID has a matching quantity at the same array index.
            for (const lesson of this.cart) {
                const index = order.lessonIDs.indexOf(lesson.id);
                if (index === -1) {
                    order.lessonIDs.push(lesson.id);
                    order.spaces.push(1);
                } else {
                    order.spaces[index]++;
                }
            }

            this.submitting = true;
            this.checkoutError = "";
            try {
                const response = await fetch(this.apiUrl + "/orders", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(order)
                });
                const result = await response.json();
                if (!response.ok || !result.acknowledged || !result.insertedId) {
                    this.checkoutError = result.error || "Could not confirm your order.";
                    return;
                }

                try {
                    await this.updateAvailability(order);
                    this.orderConfirmed = true;
                } catch (error) {
                    this.availabilityError = true;
                    await this.fetchLessons();
                }
                this.cart = [];
                this.customerName = "";
                this.phone = "";
                this.showCart = false;
            } catch (error) {
                this.checkoutError = "Could not confirm your order. Check whether it was saved before trying again.";
            } finally {
                this.submitting = false;
            }
        },
        toggleCart() {
            this.showCart = !this.showCart;
        },
        removeFromCart(index) {
            this.checkoutError = "";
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
                this.availabilityError = false;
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
