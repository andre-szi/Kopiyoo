const userService = require('../services/user.service');
const { successResponse } = require('../utils/response');

class UserController {
  async getCustomers(req, res, next) {
    try {
      const customers = await userService.getAllCustomers(req.query);
      return successResponse(res, 'Data pelanggan berhasil diambil', customers, 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UserController();
