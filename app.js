const app = Vue.createApp({
    data() {
        return {
            searchQuery: "",
            sortBy: "subject",
            sortOrder: "ascending",
            showCart: false,
            orderConfirmed: false,
            cart: [],
            customerName: "",
            phone: "",
            lessons: [
                { id: 1, subject: "Maths", location: "Hendon", price: 20, spaces: 5, icon: "fa-calculator" },
                { id: 2, subject: "English", location: "Barnet", price: 18, spaces: 5, icon: "fa-book" },
                { id: 3, subject: "Science", location: "Finchley", price: 25, spaces: 5, icon: "fa-flask" },
                { id: 4, subject: "Art", location: "Edgware", price: 15, spaces: 5, icon: "fa-palette" },
                { id: 5, subject: "Music", location: "Harrow", price: 22, spaces: 5, icon: "fa-music" },
                { id: 6, subject: "Football", location: "Wembley", price: 12, spaces: 5, icon: "fa-futbol" },
                { id: 7, subject: "Coding", location: "Hendon", price: 24, spaces: 5, icon: "fa-code" },
                { id: 8, subject: "Drama", location: "Barnet", price: 16, spaces: 5, icon: "fa-masks-theater" },
                { id: 9, subject: "Chess", location: "Harrow", price: 10, spaces: 5, icon: "fa-chess" },
                { id: 10, subject: "Swimming", location: "Finchley", price: 19, spaces: 5, icon: "fa-person-swimming" }
            ]
        };
    },
    methods: {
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
            lesson.spaces++;

            if (this.cart.length === 0) {
                this.showCart = false;
            }
        },
        addToCart(lesson) {
            if (lesson.spaces > 0) {
                this.orderConfirmed = false;
                this.cart.push(lesson);
                lesson.spaces--;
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
                return lesson.subject.toLowerCase().includes(query) ||
                    lesson.location.toLowerCase().includes(query) ||
                    String(lesson.price).includes(query) ||
                    String(lesson.spaces).includes(query);
            });

            lessons.sort((a, b) => {
                if (field === "subject" || field === "location") {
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
