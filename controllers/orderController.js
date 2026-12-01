import { orderService } from "../services/orderService.js";

export const orderController = {
  async getAll(req, res) {
    try {
      const filter = {};
      if (req.query.username) filter.username = req.query.username;
      if (req.query.status) {
        if (!mongoose.Types.ObjectId.isValid(req.query.status)) {
          return res.status(400).json({ error: "Nieprawidłowe ID statusu" });
        }
        filter.status = req.query.status;
      }
      res.json(await orderService.getOrders(filter));
    } catch (err) {
      res.status(500).json({ error: "Błąd pobierania zamówień" });
    }
  },

  async getById(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: "Nieprawidłowe ID zamówienia" });
    }
    try {
      const order = await orderService.getOrderById(req.params.id);
      if (!order)
        return res.status(404).json({ error: "Nie znaleziono zamówienia" });
      res.json(order);
    } catch (err) {
      res.status(500).json({ error: "Błąd pobierania zamówienia" });
    }
  },

  async create(req, res) {
    try {
      const created = await orderService.createOrder(req.body);
      res.status(201).json(created);
    } catch (err) {
      if (err.message === "PRODUCT_NOT_FOUND")
        return res.status(404).json({ error: err.message });
      if (err.name === "ValidationError" || err.name === "CastError") {
        return res.status(400).json({ error: err.message });
      }
      res.status(500).json({ error: "Błąd tworzenia zamówienia" });
    }
  },

  async changeOrderStatus(req, res) {
    try {
      const updatedOrder = await orderService.changeOrderStatus(
        req.params.id,
        req.body.statusId,
      );
      res.json(updatedOrder);
    } catch (error) {
      if (error.message.includes("nie istnieje")) {
        res.status(404).json({ error: error.message });
      }
      if (error.message.includes("nie można zmienić")) {
        res.status(400).json({ error: error.message });
      }

      res.status(500).json({
        error: "Wystąpił błąd serwera podczas zmiany statusu zamówienia.",
      });
    }
  },
};
