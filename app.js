const app = Vue.createApp({
    data() {
        return {
            teachers: [],
            selectedTeacher: null,
            teacherError: false,
            searchQuery: "",
            requestId: 0,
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
            apiUrl: "https://m01005309-backend.onrender.com",
            lessons: [],
            loading: true,
            loadError: false
        };
    },
    created() {
        this.fetchTeachers();
        this.fetchLessons();
    },
    methods: {
        async fetchTeachers() {
            this.teacherError = false;
            try {
                const response = await fetch(this.apiUrl + "/teachers");
                if (!response.ok) {
                    throw new Error("Could not load teachers");
                }
                this.teachers = await response.json();
            } catch (error) {
                this.teacherError = true;
            }
        },
        async fetchLessons() {
            const query = this.searchQuery.trim();
            const teacher = this.selectedTeacher;
            let path = "/lessons";
            if (query) {
                path = "/search?q=" + encodeURIComponent(query);
            } else if (teacher) {
                path = "/teachers/" + teacher._id + "/lessons";
            }
            const requestId = ++this.requestId;
            this.loading = true;
            this.loadError = false;
            try {
                const response = await fetch(this.apiUrl + path);
                if (!response.ok) {
                    throw new Error("Could not load lessons");
                }
                const lessons = await response.json();
                // Ignore older responses if the user has typed another search.
                if (requestId === this.requestId) {
                    // Keep only the selected teacher's lessons in the server search results.
                    if (query && teacher) {
                        this.lessons = lessons.filter(lesson => teacher.lessonIDs.includes(lesson.id));
                    } else {
                        this.lessons = lessons;
                    }
                }
            } catch (error) {
                if (requestId === this.requestId) {
                    this.loadError = true;
                }
            } finally {
                if (requestId === this.requestId) {
                    this.loading = false;
                }
            }
        },
        availableSpaces(lesson) {
            const reserved = this.cart.filter(item => item.id === lesson.id).length;
            return Math.max(0, lesson.space - reserved);
        },
        async updateAvailability(order) {
            // Read current counts for all lessons, including those outside the search results.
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
                }
                this.cart = [];
                this.customerName = "";
                this.phone = "";
                this.showCart = false;
                await this.fetchLessons();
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
            this.cart.splice(index, 1);

            if (this.cart.length === 0) {
                this.showCart = false;
            }
        },
        addToCart(lesson) {
            if (this.availableSpaces(lesson) > 0) {
                this.orderConfirmed = false;
                this.availabilityError = false;
                this.cart.push(lesson);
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
            const lessons = this.lessons.slice();

            lessons.sort((a, b) => {
                if (field === "space") {
                    return this.availableSpaces(a) - this.availableSpaces(b);
                }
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
