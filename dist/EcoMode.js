"use strict";
const homebridge_1 = require("homebridge");
module.exports = (homebridge) => {
    var _a;
    return _a = class EcoMode extends homebridge.hap.Characteristic {
            constructor() {
                super('Eco', _a.UUID, {
                    format: homebridge_1.Formats.BOOL,
                    perms: [homebridge_1.Perms.PAIRED_WRITE, homebridge_1.Perms.PAIRED_READ, homebridge_1.Perms.NOTIFY]
                });
                this.value = this.getDefaultValue();
            }
        },
        _a.UUID = 'f66de49d-792e-44a6-99c8-5e3576328ba1',
        _a;
};
//# sourceMappingURL=EcoMode.js.map